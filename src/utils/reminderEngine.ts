const LAST_REMINDER_DATE_KEY = 'toeic_800_last_reminder_notified_v1';

export function isNotificationApiSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationApiSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestReminderPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationApiSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function showStudyNotification(title: string, body: string): Promise<boolean> {
  if (!isNotificationApiSupported() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag: 'toeic-800-daily-reminder',
        });
        return true;
      }
    }
    new Notification(title, { body, icon: '/icon.svg' });
    return true;
  } catch {
    return false;
  }
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Checks whether the current local time has reached/passed `reminderTime` ("HH:MM")
 * and triggers at most 1 notification per day when SRS cards are due or daily goal isn't done.
 */
export async function checkAndFireDailyReminder(params: {
  enabled: boolean;
  reminderTime: string;
  dueSrsCount: number;
  todayCompleted: boolean;
}): Promise<boolean> {
  if (!params.enabled) return false;
  if (params.todayCompleted && params.dueSrsCount === 0) return false;

  const today = getTodayIso();
  try {
    if (localStorage.getItem(LAST_REMINDER_DATE_KEY) === today) return false;
  } catch {
    // ignore
  }

  const [hhStr, mmStr] = (params.reminderTime || '20:00').split(':');
  const targetH = Number(hhStr) || 20;
  const targetM = Number(mmStr) || 0;
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const targetMins = targetH * 60 + targetM;

  if (nowMins < targetMins) return false;

  const parts: string[] = [];
  if (params.dueSrsCount > 0) parts.push(`${params.dueSrsCount} thẻ Flashcard SRS cần ôn`);
  if (!params.todayCompleted) parts.push('chưa chốt Streak hôm nay (chỉ cần 10 phút Micro-session!)');

  const fired = await showStudyNotification(
    'TOEIC 800+ • Nhắc lịch học hôm nay!',
    `Bạn có ${parts.join(' và ')}. Mở app làm ngay kẻo đứt chuỗi!`
  );

  if (fired) {
    try {
      localStorage.setItem(LAST_REMINDER_DATE_KEY, today);
    } catch {
      // ignore
    }
  }
  return fired;
}

/**
 * Generates and downloads a recurring 90-day `.ics` Calendar Alarm file
 * so iPhone (iOS Calendar) and Android Google Calendar reliably ring every day even when the browser is closed!
 */
export function downloadDailyReminderIcs(reminderTime: string): void {
  const [hhStr, mmStr] = (reminderTime || '20:00').split(':');
  const hh = String(Math.max(0, Math.min(23, Number(hhStr) || 20))).padStart(2, '0');
  const mm = String(Math.max(0, Math.min(59, Number(mmStr) || 0))).padStart(2, '0');

  const start = new Date();
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');

  const dtStart = `${y}${m}${d}T${hh}${mm}00`;
  const endMins = Number(hh) * 60 + Number(mm) + 30;
  const endH = String(Math.floor(endMins / 60) % 24).padStart(2, '0');
  const endM = String(endMins % 60).padStart(2, '0');
  const dtEnd = `${y}${m}${d}T${endH}${endM}00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TOEIC 800+ Mastery//Daily Reminder//VI',
    'BEGIN:VEVENT',
    `UID:toeic-800-daily-${Date.now()}@web-learning-toeic`,
    `DTSTAMP:${y}${m}${d}T000000Z`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    'RRULE:FREQ=DAILY;COUNT=90',
    'SUMMARY:Ôn thẻ SRS & Luyện TOEIC 800+ (90 Ngày)',
    'DESCRIPTION:Mở https://web-learning-toeic.vercel.app/ để ôn Flashcard SRS (1-3-7-14 ngày) và giữ Streak!',
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Đến giờ ôn TOEIC 800+ & Flashcard SRS!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `toeic-800-reminder-${hh}${mm}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
