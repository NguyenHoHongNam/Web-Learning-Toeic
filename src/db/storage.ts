import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ActiveSession,
  AIExplanation,
  CoreVocabItem,
  ExamAttempt,
  ExamSet,
  ExplanationCacheRecord,
  Flashcard,
  GrammarLesson,
  MediaBlobRecord,
  MistakeRecord,
  StudyProgress,
  TextOnlyBackupPayload,
  UserSettings,
} from '../types/toeic';

const DB_NAME = 'toeic-800-mastery-db';
const DB_VERSION = 2;
const SETTINGS_KEY = 'toeic_800_user_settings_v1';
const ACTIVE_SESSION_ID = 'current';
const STUDY_PROGRESS_KEY = 'studyProgress';

interface ToeicDBSchema extends DBSchema {
  exams: {
    key: string;
    value: ExamSet;
  };
  mediaBlobs: {
    key: string;
    value: MediaBlobRecord;
  };
  attempts: {
    key: string;
    value: ExamAttempt;
  };
  activeSessions: {
    key: string;
    value: ActiveSession;
  };
  mistakes: {
    key: string;
    value: MistakeRecord;
  };
  flashcards: {
    key: string;
    value: Flashcard;
  };
  explanationCache: {
    key: string;
    value: ExplanationCacheRecord;
  };
  meta: {
    key: string;
    value: { key: string; value: StudyProgress };
  };
  customVocab: {
    key: string;
    value: CoreVocabItem;
  };
  customLessons: {
    key: string;
    value: GrammarLesson;
  };
}

let dbPromise: Promise<IDBPDatabase<ToeicDBSchema>> | null = null;

function getDB(): Promise<IDBPDatabase<ToeicDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<ToeicDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('exams')) {
          db.createObjectStore('exams', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('mediaBlobs')) {
          db.createObjectStore('mediaBlobs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('attempts')) {
          db.createObjectStore('attempts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('activeSessions')) {
          db.createObjectStore('activeSessions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('mistakes')) {
          db.createObjectStore('mistakes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('flashcards')) {
          db.createObjectStore('flashcards', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('explanationCache')) {
          db.createObjectStore('explanationCache', { keyPath: 'questionId' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('customVocab')) {
          db.createObjectStore('customVocab', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('customLessons')) {
          db.createObjectStore('customLessons', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

/* ==================== localStorage Settings ==================== */

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  apiKey: '',
  ttsRate: 1.0,
  hideBriefingParts: [],
  autoRotateAccent: true,
  completedLessonIds: [],
  masteredVocabIds: [],
  aiEconomyMode: true,
  dailyAiLimit: 40,
  reminderEnabled: false,
  reminderTime: '20:00',
  supabaseUrl: '',
  supabaseAnonKey: '',
  supabaseSyncCode: '',
  supabaseAutoSync: false,
};

export function loadUserSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      return { ...DEFAULT_SETTINGS, theme: prefersDark ? 'dark' : 'light' };
    }
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      hideBriefingParts: Array.isArray(parsed.hideBriefingParts)
        ? parsed.hideBriefingParts
        : [],
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds
        : [],
      masteredVocabIds: Array.isArray(parsed.masteredVocabIds)
        ? parsed.masteredVocabIds
        : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveUserSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues for lightweight settings
  }
}

/* ==================== Exams ==================== */

export async function getAllExams(): Promise<ExamSet[]> {
  const db = await getDB();
  const exams = await db.getAll('exams');
  return exams.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getExamById(id: string): Promise<ExamSet | undefined> {
  const db = await getDB();
  return db.get('exams', id);
}

export async function saveExam(exam: ExamSet): Promise<void> {
  const db = await getDB();
  await db.put('exams', exam);
}

export async function deleteExam(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('exams', id);
}

export async function seedOfflineExams(offlineExams: ExamSet[]): Promise<ExamSet[]> {
  const db = await getDB();
  const existing = await db.getAll('exams');
  const existingIds = new Set(existing.map((e) => e.id));

  const tx = db.transaction('exams', 'readwrite');
  for (const exam of offlineExams) {
    if (!existingIds.has(exam.id)) {
      await tx.store.put(exam);
    }
  }
  await tx.done;
  return getAllExams();
}

/* ==================== Media Blobs (separate store, never in JSON backup) ==================== */

export async function saveMediaBlob(record: MediaBlobRecord): Promise<void> {
  const db = await getDB();
  await db.put('mediaBlobs', record);
}

export async function getMediaBlob(id: string): Promise<MediaBlobRecord | undefined> {
  const db = await getDB();
  return db.get('mediaBlobs', id);
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('mediaBlobs', id);
}

/* ==================== Active Session (Auto-save & Resume) ==================== */

export async function saveActiveSession(
  session: Omit<ActiveSession, 'id' | 'updatedAt'>
): Promise<ActiveSession> {
  const db = await getDB();
  const full: ActiveSession = {
    ...session,
    id: ACTIVE_SESSION_ID,
    updatedAt: Date.now(),
  };
  await db.put('activeSessions', full);
  return full;
}

export async function getActiveSession(): Promise<ActiveSession | undefined> {
  const db = await getDB();
  return db.get('activeSessions', ACTIVE_SESSION_ID);
}

export async function clearActiveSession(): Promise<void> {
  const db = await getDB();
  await db.delete('activeSessions', ACTIVE_SESSION_ID);
}

/* ==================== Attempts ==================== */

export async function saveAttempt(attempt: ExamAttempt): Promise<void> {
  const db = await getDB();
  await db.put('attempts', attempt);
}

export async function getAllAttempts(): Promise<ExamAttempt[]> {
  const db = await getDB();
  const list = await db.getAll('attempts');
  return list.sort((a, b) => b.completedAt - a.completedAt);
}

/* ==================== Mistakes ==================== */

export async function getAllMistakes(): Promise<MistakeRecord[]> {
  const db = await getDB();
  const list = await db.getAll('mistakes');
  return list.sort((a, b) => b.lastWrongAt - a.lastWrongAt);
}

export async function upsertMistake(record: MistakeRecord): Promise<void> {
  const db = await getDB();
  const existing = await db.get('mistakes', record.id);
  if (existing) {
    await db.put('mistakes', {
      ...existing,
      ...record,
      wrongCount: existing.wrongCount + 1,
      resolved: false,
      personalNote: existing.personalNote ?? record.personalNote,
      explanation: record.explanation ?? existing.explanation,
      lastWrongAt: Date.now(),
    });
  } else {
    await db.put('mistakes', record);
  }
}

export async function updateMistake(record: MistakeRecord): Promise<void> {
  const db = await getDB();
  await db.put('mistakes', record);
}

/* ==================== Explanation Cache ==================== */

export async function getCachedExplanation(
  questionId: string
): Promise<AIExplanation | undefined> {
  const db = await getDB();
  const rec = await db.get('explanationCache', questionId);
  return rec?.explanation;
}

export async function cacheExplanation(
  questionId: string,
  explanation: AIExplanation
): Promise<void> {
  const db = await getDB();
  await db.put('explanationCache', { questionId, explanation });
}

/* ==================== Flashcards (SRS) ==================== */

export async function getAllFlashcards(): Promise<Flashcard[]> {
  const db = await getDB();
  const list = await db.getAll('flashcards');
  return list.sort((a, b) => a.nextReviewAt - b.nextReviewAt);
}

export async function saveFlashcard(card: Flashcard): Promise<void> {
  const db = await getDB();
  await db.put('flashcards', card);
}

export async function deleteFlashcard(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('flashcards', id);
}

export async function countDueFlashcards(): Promise<number> {
  const cards = await getAllFlashcards();
  const now = Date.now();
  return cards.filter((c) => c.nextReviewAt <= now).length;
}

/* ==================== Study Progress ==================== */

function getTodayIsoDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export async function getStudyProgress(): Promise<StudyProgress> {
  const db = await getDB();
  const existing = await db.get('meta', STUDY_PROGRESS_KEY);
  if (existing?.value) {
    return existing.value;
  }
  const today = getTodayIsoDate();
  const initial: StudyProgress = {
    startDate: today,
    currentDay: 1,
    streak: 0,
    streakFreezesLeft: 2,
    lastFreezeResetMonth: today.slice(0, 7),
    completedDays: {},
  };
  await db.put('meta', { key: STUDY_PROGRESS_KEY, value: initial });
  return initial;
}

export async function saveStudyProgress(progress: StudyProgress): Promise<void> {
  const db = await getDB();
  await db.put('meta', { key: STUDY_PROGRESS_KEY, value: progress });
}

/* ==================== Custom AI / Imported Study Content ==================== */

export async function getAllCustomVocab(): Promise<CoreVocabItem[]> {
  const db = await getDB();
  const list = await db.getAll('customVocab');
  return list.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

export async function saveCustomVocabBatch(items: CoreVocabItem[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('customVocab', 'readwrite');
  for (const item of items) {
    await tx.store.put({
      ...item,
      isCustom: true,
      createdAt: item.createdAt ?? Date.now(),
    });
  }
  await tx.done;
}

export async function deleteCustomVocab(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('customVocab', id);
}

export async function getAllCustomLessons(): Promise<GrammarLesson[]> {
  const db = await getDB();
  const list = await db.getAll('customLessons');
  return list.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

export async function saveCustomLesson(lesson: GrammarLesson): Promise<void> {
  const db = await getDB();
  await db.put('customLessons', {
    ...lesson,
    isCustom: true,
    createdAt: lesson.createdAt ?? Date.now(),
  });
}

export async function deleteCustomLesson(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('customLessons', id);
}

/* ==================== Text-only Export / Import Backup ==================== */

export async function exportTextBackup(): Promise<TextOnlyBackupPayload> {
  const db = await getDB();
  const [
    exams,
    attempts,
    mistakes,
    flashcards,
    explanations,
    studyProgress,
    customVocab,
    customLessons,
  ] = await Promise.all([
    db.getAll('exams'),
    db.getAll('attempts'),
    db.getAll('mistakes'),
    db.getAll('flashcards'),
    db.getAll('explanationCache'),
    getStudyProgress(),
    db.getAll('customVocab'),
    db.getAll('customLessons'),
  ]);

  return {
    version: 2,
    exportedAt: Date.now(),
    exams,
    attempts,
    mistakes,
    flashcards,
    explanations,
    studyProgress,
    customVocab,
    customLessons,
  };
}

export async function importTextBackup(payload: TextOnlyBackupPayload): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    [
      'exams',
      'attempts',
      'mistakes',
      'flashcards',
      'explanationCache',
      'meta',
      'customVocab',
      'customLessons',
    ],
    'readwrite'
  );

  for (const exam of payload.exams ?? []) {
    await tx.objectStore('exams').put(exam);
  }
  for (const attempt of payload.attempts ?? []) {
    await tx.objectStore('attempts').put(attempt);
  }
  for (const mistake of payload.mistakes ?? []) {
    await tx.objectStore('mistakes').put(mistake);
  }
  for (const card of payload.flashcards ?? []) {
    await tx.objectStore('flashcards').put(card);
  }
  for (const exp of payload.explanations ?? []) {
    await tx.objectStore('explanationCache').put(exp);
  }
  for (const vocab of payload.customVocab ?? []) {
    await tx.objectStore('customVocab').put(vocab);
  }
  for (const lesson of payload.customLessons ?? []) {
    await tx.objectStore('customLessons').put(lesson);
  }
  if (payload.studyProgress) {
    await tx.objectStore('meta').put({
      key: STUDY_PROGRESS_KEY,
      value: payload.studyProgress,
    });
  }

  await tx.done;
}
