export type AiFeatureCategory =
  | 'connection_test'
  | 'exam_gen'
  | 'pdf_ocr'
  | 'text_extract'
  | 'explain'
  | 'transcript'
  | 'vocab'
  | 'lesson'
  | 'weakness';

export interface DailyAiUsageStats {
  date: string; // YYYY-MM-DD
  calls: number;
  cacheHits: number;
  estimatedTokens: number;
  byFeature: Partial<Record<AiFeatureCategory, number>>;
  lastCallAt?: number;
}

const QUOTA_STORAGE_KEY = 'toeic_800_ai_quota_v1';

function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayAiUsage(): DailyAiUsageStats {
  const today = todayKey();
  try {
    const raw = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyAiUsageStats;
      if (parsed && parsed.date === today) {
        return {
          date: today,
          calls: Number(parsed.calls) || 0,
          cacheHits: Number(parsed.cacheHits) || 0,
          estimatedTokens: Number(parsed.estimatedTokens) || 0,
          byFeature: parsed.byFeature ?? {},
          lastCallAt: parsed.lastCallAt,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    date: today,
    calls: 0,
    cacheHits: 0,
    estimatedTokens: 0,
    byFeature: {},
  };
}

function persistUsage(stats: DailyAiUsageStats): void {
  try {
    localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(stats));
    window.dispatchEvent(new CustomEvent('toeic-ai-quota-updated', { detail: stats }));
  } catch {
    // ignore
  }
}

export function recordAiCall(
  feature: AiFeatureCategory,
  approxChars = 2000
): DailyAiUsageStats {
  const cur = getTodayAiUsage();
  const next: DailyAiUsageStats = {
    ...cur,
    calls: cur.calls + 1,
    estimatedTokens: cur.estimatedTokens + Math.max(50, Math.round(approxChars / 4)),
    byFeature: {
      ...cur.byFeature,
      [feature]: (cur.byFeature[feature] ?? 0) + 1,
    },
    lastCallAt: Date.now(),
  };
  persistUsage(next);
  return next;
}

export function recordAiCacheHit(): DailyAiUsageStats {
  const cur = getTodayAiUsage();
  const next: DailyAiUsageStats = {
    ...cur,
    cacheHits: cur.cacheHits + 1,
  };
  persistUsage(next);
  return next;
}

export function resetTodayAiUsage(): DailyAiUsageStats {
  const fresh: DailyAiUsageStats = {
    date: todayKey(),
    calls: 0,
    cacheHits: 0,
    estimatedTokens: 0,
    byFeature: {},
  };
  persistUsage(fresh);
  return fresh;
}

export const AI_FEATURE_LABELS: Record<AiFeatureCategory, string> = {
  connection_test: 'Kiểm tra kết nối',
  exam_gen: 'AI Sinh đề mới',
  pdf_ocr: 'AI Bóc tách PDF/Ảnh',
  text_extract: 'Chuẩn hóa Text/URL',
  explain: 'AI Giải thích lỗi sai',
  transcript: 'AI Bóc Transcript MP3',
  vocab: 'AI Tạo/Bóc từ vựng',
  lesson: 'AI Soạn bài ngữ pháp',
  weakness: 'AI Sinh đề vá điểm yếu',
};
