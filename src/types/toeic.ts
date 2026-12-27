export type ToeicPart = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type AnswerOption = 'A' | 'B' | 'C' | 'D';

export type AccentType = 'US' | 'UK' | 'AU' | 'CA';

export type ErrorTagType =
  | 'Word Form'
  | 'Thì & Chia động từ'
  | 'Giới từ & Liên từ'
  | 'Từ vựng & Collocation'
  | 'Suy luận (Inference)'
  | 'Câu hỏi NOT/TRUE'
  | 'Liên kết đa đoạn'
  | 'Bẫy đồng âm/Phát âm';

export interface ParaphraseItem {
  source: string;
  target: string;
  meaning: string;
}

export interface AIExplanation {
  errorTag: ErrorTagType;
  trapAnalysis: string;
  formulaAndTips: string;
  translation: string;
  paraphrases: ParaphraseItem[];
  cachedAt: number;
}

export interface Question {
  id: string;
  number: number;
  text: string;
  /** Part 2 only has options A, B, C (D is optional). */
  options: {
    A: string;
    B: string;
    C: string;
    D?: string;
  };
  correctAnswer: AnswerOption;
  explanation?: AIExplanation;
}

export interface Passage {
  label: string;
  /** Supports Markdown tables, emails, notices, and [1] [2] [3] [4] insertion markers. */
  content: string;
}

export interface AudioScriptLine {
  id: string;
  speaker: string;
  gender: 'male' | 'female';
  accent?: AccentType;
  text: string;
}

export interface QuestionGroup {
  id: string;
  part: ToeicPart;
  passageTitle?: string;
  passages?: Passage[];
  imageBlobId?: string;
  imageUrl?: string;
  audioStartTime?: number;
  audioEndTime?: number;
  audioScript?: AudioScriptLine[];
  questions: Question[];
}

export interface ExamSet {
  id: string;
  title: string;
  description?: string;
  sourceType: 'ai' | 'url' | 'file' | 'text' | 'offline';
  category: 'practice' | 'mini_test' | 'full_test';
  createdAt: number;
  parts: ToeicPart[];
  durationMinutes: number;
  audioBlobId?: string;
  pdfBlobId?: string;
  isAnswerSheetMode?: boolean;
  groups: QuestionGroup[];
}

export interface HighlightEntry {
  id: string;
  groupId: string;
  passageIndex: number;
  quote: string;
  occurrence: number;
}

export interface PartStat {
  correct: number;
  total: number;
  avgSeconds: number;
}

export interface EtsScore {
  listening: number;
  reading: number;
  total: number;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  category: ExamSet['category'];
  selectedParts: ToeicPart[];
  mode: 'practice' | 'exam';
  startedAt: number;
  completedAt: number;
  answers: Record<string, AnswerOption>;
  timeSpentPerQuestion: Record<string, number>;
  flaggedIds: string[];
  partStats: Partial<Record<ToeicPart, PartStat>>;
  etsScore?: EtsScore;
}

export interface ActiveSession {
  id: string;
  examId: string;
  examTitle: string;
  selectedParts: ToeicPart[];
  mode: 'practice' | 'exam';
  strictListeningExam?: boolean;
  currentIndex: number;
  answers: Record<string, AnswerOption>;
  strikethroughs: Record<string, AnswerOption[]>;
  highlights: HighlightEntry[];
  flaggedIds: string[];
  remainingSeconds: number;
  elapsedSeconds: number;
  timeSpentPerQuestion: Record<string, number>;
  updatedAt: number;
}

export interface MistakeRecord {
  id: string;
  questionId: string;
  examId: string;
  part: ToeicPart;
  questionSnapshot: Question;
  groupContextSnapshot?: Pick<
    QuestionGroup,
    | 'passageTitle'
    | 'passages'
    | 'audioScript'
    | 'imageUrl'
    | 'imageBlobId'
    | 'audioStartTime'
    | 'audioEndTime'
  >;
  userWrongAnswer: AnswerOption;
  errorTag?: ErrorTagType;
  explanation?: AIExplanation;
  personalNote?: string;
  resolved: boolean;
  wrongCount: number;
  lastWrongAt: number;
}

export interface Flashcard {
  id: string;
  sourcePhrase: string;
  targetPhrase: string;
  meaning: string;
  contextSentence?: string;
  intervalDays: number;
  nextReviewAt: number;
  reviewCount: number;
  createdAt: number;
}

export interface StudyDayCompletion {
  dayNumber: number;
  type: 'full' | 'micro' | 'rest';
  completedAt: number;
}

export interface StudyProgress {
  startDate: string;
  currentDay: number;
  streak: number;
  streakFreezesLeft: number;
  lastFreezeResetMonth?: string;
  lastStudyDate?: string;
  completedDays: Record<string, StudyDayCompletion>;
}

export interface MediaBlobRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  name?: string;
  createdAt: number;
}

export interface ExplanationCacheRecord {
  questionId: string;
  explanation: AIExplanation;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  apiKey: string;
  ttsRate: number;
  hideBriefingParts: ToeicPart[];
  autoRotateAccent: boolean;
  completedLessonIds: string[];
  masteredVocabIds: string[];
  aiEconomyMode: boolean;
  dailyAiLimit: number;
  reminderEnabled: boolean;
  reminderTime: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseSyncCode: string;
  supabaseAutoSync: boolean;
}

export interface QuickCheckQuestion {
  id: string;
  sentence: string;
  options: { A: string; B: string; C: string; D: string };
  correct: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export interface GrammarLesson {
  id: string;
  order: number;
  title: string;
  level: 'Nền tảng (500–650)' | 'Tăng tốc (650–750)' | 'Ăn điểm 800+';
  frequency: string;
  estimatedMinutes: number;
  summary: string;
  keyFormulas: { formula: string; note: string; example: string }[];
  etsTraps: string[];
  quickCheck: QuickCheckQuestion[];
  isCustom?: boolean;
  createdAt?: number;
}

export interface CoreVocabItem {
  id: string;
  word: string;
  ipa: string;
  pos: string;
  meaning: string;
  collocation: string;
  example: string;
  topic: string;
  isCustom?: boolean;
  createdAt?: number;
}

export interface TextOnlyBackupPayload {
  version: number;
  exportedAt: number;
  exams: ExamSet[];
  attempts: ExamAttempt[];
  mistakes: MistakeRecord[];
  flashcards: Flashcard[];
  explanations: ExplanationCacheRecord[];
  studyProgress: StudyProgress;
  customVocab?: CoreVocabItem[];
  customLessons?: GrammarLesson[];
}

export type AppTab = 'study' | 'exams' | 'tactics' | 'roadmap' | 'mistakes';
