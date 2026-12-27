import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { PDFDocument } from 'pdf-lib';
import type {
  AccentType,
  AIExplanation,
  AnswerOption,
  AudioScriptLine,
  CoreVocabItem,
  ErrorTagType,
  ExamSet,
  GrammarLesson,
  Passage,
  Question,
  QuestionGroup,
  ToeicPart,
} from '../types/toeic';
import { cacheExplanation, getCachedExplanation, loadUserSettings } from '../db/storage';
import { PART_PACING_RULES } from '../utils/etsScoring';
import {
  recordAiCacheHit,
  recordAiCall,
  type AiFeatureCategory,
} from '../utils/aiQuotaTracker';

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const GEMINI_MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3-flash-preview',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
] as const;

const ACTIVE_MODEL_STORAGE_KEY = 'toeic_800_active_gemini_model_v1';

export function getActiveGeminiModel(): string {
  try {
    const saved = localStorage.getItem(ACTIVE_MODEL_STORAGE_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  return GEMINI_MODEL;
}

export function setActiveGeminiModel(modelName: string): void {
  const cleaned = modelName.replace(/^models\//, '').trim();
  if (!cleaned) return;
  try {
    localStorage.setItem(ACTIVE_MODEL_STORAGE_KEY, cleaned);
  } catch {
    // ignore storage errors
  }
}

function isModelUnavailableError(err: unknown): boolean {
  const msg = (
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : JSON.stringify(err)
  ).toLowerCase();
  return (
    msg.includes('404') ||
    msg.includes('not_found') ||
    msg.includes('no longer available') ||
    msg.includes('is not found for api version') ||
    msg.includes('not supported for generatecontent')
  );
}

type GenerateRequestWithoutModel = Omit<
  Parameters<GoogleGenAI['models']['generateContent']>[0],
  'model'
>;

/**
 * Calls Gemini `generateContent` using the active model, automatically falling back across
 * newer Flash models (and dynamic `models.list()` discovery) if Google retires a model (HTTP 404).
 * Also tracks daily AI call usage for the Quota Monitor.
 */
async function generateWithFallback(
  ai: GoogleGenAI,
  request: GenerateRequestWithoutModel,
  feature: AiFeatureCategory = 'exam_gen'
): Promise<{
  response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>;
  usedModel: string;
}> {
  const preferred = getActiveGeminiModel();
  const tried = new Set<string>();
  const queue: string[] = [
    preferred,
    ...GEMINI_MODEL_CANDIDATES.filter((m) => m !== preferred),
  ];

  let lastErr: unknown;

  for (const model of queue) {
    if (tried.has(model)) continue;
    tried.add(model);
    try {
      const response = await ai.models.generateContent({
        model,
        ...request,
      });
      if (model !== preferred) {
        setActiveGeminiModel(model);
      }
      const approxChars =
        (typeof request.contents === 'string' ? request.contents.length : 4000) +
        (response.text?.length ?? 1000);
      recordAiCall(feature, approxChars);
      return { response, usedModel: model };
    } catch (err) {
      lastErr = err;
      if (!isModelUnavailableError(err)) {
        throw err;
      }
    }
  }

  // Last resort: query the user's live model catalog for any available Gemini Flash model
  try {
    const pager = await ai.models.list();
    const discovered: string[] = [];
    for await (const m of pager) {
      const rawName = (m.name ?? '').replace(/^models\//, '');
      if (
        rawName.startsWith('gemini-') &&
        rawName.includes('flash') &&
        !rawName.includes('image') &&
        !rawName.includes('tts') &&
        !rawName.includes('live') &&
        !tried.has(rawName)
      ) {
        discovered.push(rawName);
      }
    }
    // Prefer highest version / newest flash models first
    discovered.sort((a, b) => b.localeCompare(a));

    for (const model of discovered.slice(0, 4)) {
      tried.add(model);
      try {
        const response = await ai.models.generateContent({
          model,
          ...request,
        });
        setActiveGeminiModel(model);
        const approxChars =
          (typeof request.contents === 'string' ? request.contents.length : 4000) +
          (response.text?.length ?? 1000);
        recordAiCall(feature, approxChars);
        return { response, usedModel: model };
      } catch (err) {
        lastErr = err;
        if (!isModelUnavailableError(err)) {
          throw err;
        }
      }
    }
  } catch {
    // Ignore models.list errors and surface the original generateContent error
  }

  throw lastErr;
}

const VALID_ERROR_TAGS: ErrorTagType[] = [
  'Word Form',
  'Thì & Chia động từ',
  'Giới từ & Liên từ',
  'Từ vựng & Collocation',
  'Suy luận (Inference)',
  'Câu hỏi NOT/TRUE',
  'Liên kết đa đoạn',
  'Bẫy đồng âm/Phát âm',
];

function createClient(apiKey: string): GoogleGenAI {
  const cleaned = apiKey.trim();
  if (!cleaned) {
    throw new Error(
      'Bạn chưa nhập Gemini API Key. Hãy bấm nút "Cài đặt API Key" trên thanh điều hướng.'
    );
  }
  return new GoogleGenAI({ apiKey: cleaned });
}

export function formatGeminiError(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : JSON.stringify(err);

  const lower = raw.toLowerCase();

  if (lower.includes('402') || lower.includes('prepayment credits are depleted')) {
    return 'Lỗi 402: Project Google AI Studio của API Key này đã hết credit trả trước. Hãy vào aistudio.google.com tạo API Key mới ở project Free Tier (miễn phí) hoặc nạp thêm credit vào project hiện tại.';
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('401') ||
    lower.includes('invalid argument')
  ) {
    return 'API Key không hợp lệ hoặc bị sai ký tự. Vui lòng kiểm tra và sao chép lại key từ Google AI Studio.';
  }
  if (lower.includes('403') || lower.includes('permission_denied')) {
    return 'Lỗi 403: API Key không có quyền gọi Generative Language API hoặc bị chặn giới hạn domain. Hãy kiểm tra cài đặt API Key trên Google AI Studio.';
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return 'Lỗi 429: Đã chạm giới hạn tốc độ (RPM) hoặc hạn mức trong ngày của Gemini. Vui lòng đợi 30–60 giây rồi thử lại.';
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Lỗi kết nối mạng khi gọi Google Gemini API. Hãy kiểm tra kết nối Internet hoặc tắt tiện ích chặn request.';
  }
  return `Lỗi gọi Gemini API: ${raw.slice(0, 260)}`;
}

/* ==================== Strict JSON Response Schemas ==================== */

const explanationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    errorTag: {
      type: Type.STRING,
      enum: VALID_ERROR_TAGS,
    },
    trapAnalysis: { type: Type.STRING },
    formulaAndTips: { type: Type.STRING },
    translation: { type: Type.STRING },
    paraphrases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          source: { type: Type.STRING },
          target: { type: Type.STRING },
          meaning: { type: Type.STRING },
        },
        required: ['source', 'target', 'meaning'],
      },
    },
  },
  required: ['errorTag', 'trapAnalysis', 'formulaAndTips', 'translation', 'paraphrases'],
};

const examGroupsResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    suggestedTitle: { type: Type.STRING },
    groups: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          part: { type: Type.INTEGER },
          passageTitle: { type: Type.STRING },
          passages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                content: { type: Type.STRING },
              },
              required: ['label', 'content'],
            },
          },
          audioScript: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                speaker: { type: Type.STRING },
                gender: { type: Type.STRING, enum: ['male', 'female'] },
                accent: { type: Type.STRING, enum: ['US', 'UK', 'AU', 'CA'] },
                text: { type: Type.STRING },
              },
              required: ['speaker', 'gender', 'text'],
            },
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                number: { type: Type.INTEGER },
                text: { type: Type.STRING },
                optionA: { type: Type.STRING },
                optionB: { type: Type.STRING },
                optionC: { type: Type.STRING },
                optionD: { type: Type.STRING },
                correctAnswer: { type: Type.STRING, enum: ['A', 'B', 'C', 'D'] },
                explanation: explanationSchema,
              },
              required: ['number', 'text', 'optionA', 'optionB', 'optionC', 'correctAnswer'],
            },
          },
        },
        required: ['part', 'questions'],
      },
    },
  },
  required: ['groups'],
};

const vocabPackSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          ipa: { type: Type.STRING },
          pos: { type: Type.STRING },
          meaning: { type: Type.STRING },
          collocation: { type: Type.STRING },
          example: { type: Type.STRING },
        },
        required: ['word', 'ipa', 'pos', 'meaning', 'collocation', 'example'],
      },
    },
  },
  required: ['items'],
};

const customLessonSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    level: {
      type: Type.STRING,
      enum: ['Nền tảng (500–650)', 'Tăng tốc (650–750)', 'Ăn điểm 800+'],
    },
    frequency: { type: Type.STRING },
    estimatedMinutes: { type: Type.INTEGER },
    summary: { type: Type.STRING },
    keyFormulas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          formula: { type: Type.STRING },
          note: { type: Type.STRING },
          example: { type: Type.STRING },
        },
        required: ['formula', 'note', 'example'],
      },
    },
    etsTraps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    quickCheck: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          sentence: { type: Type.STRING },
          optionA: { type: Type.STRING },
          optionB: { type: Type.STRING },
          optionC: { type: Type.STRING },
          optionD: { type: Type.STRING },
          correct: { type: Type.STRING, enum: ['A', 'B', 'C', 'D'] },
          explanation: { type: Type.STRING },
        },
        required: ['sentence', 'optionA', 'optionB', 'optionC', 'optionD', 'correct', 'explanation'],
      },
    },
  },
  required: ['title', 'level', 'frequency', 'estimatedMinutes', 'summary', 'keyFormulas', 'etsTraps', 'quickCheck'],
};

/* ==================== Normalization Helpers ==================== */

interface RawGroupFromAI {
  part: number;
  passageTitle?: string;
  passages?: { label: string; content: string }[];
  audioScript?: {
    speaker: string;
    gender: 'male' | 'female';
    accent?: AccentType;
    text: string;
  }[];
  questions: {
    number: number;
    text: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD?: string;
    correctAnswer: AnswerOption;
    explanation?: Omit<AIExplanation, 'cachedAt'>;
  }[];
}

function clampPart(p: number): ToeicPart {
  if (p >= 1 && p <= 7) return Math.round(p) as ToeicPart;
  return 5;
}

function normalizeGroups(rawGroups: RawGroupFromAI[], prefixId: string): QuestionGroup[] {
  const now = Date.now();
  let runningNum = 1;

  return rawGroups
    .filter((g) => Array.isArray(g.questions) && g.questions.length > 0)
    .map((g, gIdx) => {
      const part = clampPart(g.part);
      const groupId = `${prefixId}_g${gIdx + 1}`;

      const audioScript: AudioScriptLine[] | undefined =
        g.audioScript && g.audioScript.length > 0
          ? g.audioScript.map((line, lIdx) => ({
              id: `${groupId}_s${lIdx + 1}`,
              speaker: line.speaker || 'Speaker',
              gender: line.gender === 'male' ? 'male' : 'female',
              accent: line.accent ?? (['US', 'UK', 'AU', 'CA'][lIdx % 4] as AccentType),
              text: line.text,
            }))
          : undefined;

      const questions: Question[] = g.questions.map((q, qIdx) => {
        const qNum = Number.isFinite(q.number) && q.number > 0 ? q.number : runningNum;
        runningNum = Math.max(runningNum + 1, qNum + 1);

        // Enforce Part 2 strictly having options A, B, C (no D)
        const isPart2 = part === 2;
        const cleanOptionD =
          !isPart2 && q.optionD && q.optionD.trim().length > 0
            ? q.optionD.trim()
            : !isPart2
              ? '(D)'
              : undefined;

        let ans: AnswerOption = q.correctAnswer;
        if (isPart2 && ans === 'D') ans = 'A';

        const explanation: AIExplanation | undefined = q.explanation
          ? {
              errorTag: VALID_ERROR_TAGS.includes(q.explanation.errorTag)
                ? q.explanation.errorTag
                : 'Từ vựng & Collocation',
              trapAnalysis: q.explanation.trapAnalysis,
              formulaAndTips: q.explanation.formulaAndTips,
              translation: q.explanation.translation,
              paraphrases: Array.isArray(q.explanation.paraphrases)
                ? q.explanation.paraphrases
                : [],
              cachedAt: now,
            }
          : undefined;

        return {
          id: `${groupId}_q${qIdx + 1}_${Math.random().toString(36).slice(2, 6)}`,
          number: qNum,
          text: q.text?.trim() || `Question ${qNum}`,
          options: {
            A: q.optionA?.trim() || '(A)',
            B: q.optionB?.trim() || '(B)',
            C: q.optionC?.trim() || '(C)',
            ...(cleanOptionD !== undefined ? { D: cleanOptionD } : {}),
          },
          correctAnswer: ans,
          explanation,
        };
      });

      return {
        id: groupId,
        part,
        passageTitle: g.passageTitle?.trim() || PART_PACING_RULES[part].label,
        passages:
          g.passages && g.passages.length > 0
            ? g.passages.filter((p) => p.content?.trim())
            : undefined,
        audioScript,
        questions,
      };
    });
}

export function buildExamSetFromGroups(params: {
  title: string;
  description?: string;
  sourceType: ExamSet['sourceType'];
  groups: QuestionGroup[];
  audioBlobId?: string;
}): ExamSet {
  const partsSet = new Set<ToeicPart>();
  let totalMinutes = 0;
  let totalQuestions = 0;

  for (const g of params.groups) {
    partsSet.add(g.part);
    totalQuestions += g.questions.length;
    totalMinutes += g.questions.length * PART_PACING_RULES[g.part].defaultMinutesPerQuestion;
  }

  const parts = Array.from(partsSet).sort((a, b) => a - b);
  const hasL = parts.some((p) => p <= 4);
  const hasR = parts.some((p) => p >= 5);

  let category: ExamSet['category'] = 'practice';
  if (totalQuestions >= 160 && hasL && hasR) {
    category = 'full_test';
  } else if (totalQuestions >= 40 && hasL && hasR) {
    category = 'mini_test';
  }

  return {
    id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: params.title.trim() || 'Đề TOEIC mới',
    description: params.description,
    sourceType: params.sourceType,
    category,
    createdAt: Date.now(),
    parts: parts.length > 0 ? parts : [5],
    durationMinutes: Math.max(5, Math.ceil(totalMinutes)),
    audioBlobId: params.audioBlobId,
    groups: params.groups,
  };
}

function parseJsonSafe<T>(text: string | undefined): T {
  if (!text) {
    throw new Error('Gemini không trả về dữ liệu JSON.');
  }
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

/* ==================== 1. Connection Test ==================== */

export async function testGeminiConnection(apiKey: string): Promise<{
  ok: boolean;
  latencyMs: number;
  usedModel?: string;
  message: string;
}> {
  const started = performance.now();
  try {
    const ai = createClient(apiKey);
    const { response: res, usedModel } = await generateWithFallback(
      ai,
      {
        contents: 'Reply with exact JSON: {"status":"ok"}',
        config: {
          responseMimeType: 'application/json',
          maxOutputTokens: 32,
        },
      },
      'connection_test'
    );
    const latencyMs = Math.round(performance.now() - started);
    if (res.text) {
      return {
        ok: true,
        latencyMs,
        usedModel,
        message: `Kết nối thành công tới ${usedModel} (${latencyMs}ms)!`,
      };
    }
    return {
      ok: false,
      latencyMs,
      message: 'API phản hồi nhưng không có nội dung.',
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      message: formatGeminiError(err),
    };
  }
}

/* ==================== 2. Mode 3: AI Generate New Exam Batch ==================== */

export async function generateExamBatch(
  apiKey: string,
  params: {
    part: Exclude<ToeicPart, 1>;
    level: '600' | '700' | '800+';
    topic: string;
    count: number;
    grammarFocus?: string;
    onProgress?: (msg: string) => void;
  }
): Promise<ExamSet> {
  const safeCount = Math.max(3, Math.min(20, params.count));
  params.onProgress?.(
    `AI đang soạn ${safeCount} câu Part ${params.part} chuẩn ETS (mục tiêu ${params.level})...`
  );

  const ai = createClient(apiKey);

  const partSpecificInstructions: Record<Exclude<ToeicPart, 1>, string> = {
    2: `Generate ${safeCount} separate QuestionGroups (1 question per group) for TOEIC Part 2 (Question-Response).
CRITICAL: Part 2 ONLY has 3 options: optionA, optionB, optionC (leave optionD empty or omit it!).
Include authentic 800+ traps: indirect answers ("Ask the manager", "I haven't checked yet"), word-repetition distractors, and homophone traps.
For each group, provide audioScript with 4 turns: Question (speaker: "Question"), Response A ("A. ..."), Response B ("B. ..."), Response C ("C. ..."), rotating US/UK/AU/CA accents and male/female voices.`,
    3: `Generate ${Math.max(1, Math.round(safeCount / 3))} TOEIC Part 3 Conversations (3 questions per group, totaling ~${safeCount} questions).
Each group MUST have an authentic workplace audioScript alternating between Male and Female speakers (e.g. Man/Woman) with realistic accents (US/UK/AU/CA).
At least 1 group should include a Markdown table/schedule in passages[] (Graphic question) requiring cross-referencing!`,
    4: `Generate ${Math.max(1, Math.round(safeCount / 3))} TOEIC Part 4 Short Talks (announcements, voicemails, tours, radio ads; 3 questions per group, totaling ~${safeCount} questions).
Each group MUST have an audioScript (3–5 sentences split into turns for line-by-line review) and authentic ETS distractors.`,
    5: `Generate 1 QuestionGroup with ${safeCount} TOEIC Part 5 Incomplete Sentences (use _______ for the blank).
Target ${params.level} difficulty with classic ETS traps: Word Form, Conjunction vs Preposition, Verb Tense/Participles, Business Collocations, Subjunctive/Inversion.`,
    6: `Generate ${Math.max(1, Math.round(safeCount / 4))} TOEIC Part 6 passages (4 questions per passage, totaling ~${safeCount} questions).
Format each passage in clean Markdown (Memo, Email, Notice, Letter) with blanks marked **[131]**, **[132]**, **[133]**, **[134]**.
Include at least 1 Sentence Insertion question per passage!`,
    7: `Generate ${Math.max(1, Math.min(3, Math.round(safeCount / 4)))} TOEIC Part 7 reading sets (totaling ~${safeCount} questions).
Use rich Markdown (Email headers From/To/Date/Subject, Markdown tables, Notices, Footnotes *Note:*).
Include at least one Double Passage (2 documents in passages[]) with a Cross-referencing question, a NOT/TRUE question, and a [1][2][3][4] sentence insertion question.`,
  };

  const prompt = `You are a senior ETS TOEIC test writer creating authentic practice questions for a learner targeting ${params.level}.
Topic: ${params.topic}
${params.grammarFocus ? `Specific Grammar/Skill Focus: ${params.grammarFocus}` : ''}

${partSpecificInstructions[params.part]}

REQUIREMENTS:
1. All English questions, passages, scripts, and options must be 100% natural ETS business English with ONE unambiguously correct answer.
2. Provide a concise Vietnamese explanation object for EVERY question (errorTag from the allowed Vietnamese enum, trapAnalysis explaining why distractors are traps, formulaAndTips for solving in <15s, translation into Vietnamese, and 1–2 key English-English paraphrases with Vietnamese meaning).
3. Return strictly valid JSON matching the schema.`;

  try {
    const { response: res } = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: examGroupsResponseSchema,
        temperature: 0.5,
      },
    });

    params.onProgress?.('Đang chuẩn hóa JSON & kiểm tra định dạng đề thi...');
    const parsed = parseJsonSafe<{ suggestedTitle?: string; groups: RawGroupFromAI[] }>(
      res.text
    );
    const groups = normalizeGroups(parsed.groups ?? [], `ai_p${params.part}_${Date.now()}`);

    if (groups.length === 0) {
      throw new Error('AI không sinh được câu hỏi hợp lệ. Vui lòng thử lại.');
    }

    return buildExamSetFromGroups({
      title:
        parsed.suggestedTitle ||
        `AI Part ${params.part} (${params.level}) — ${params.grammarFocus || params.topic}`,
      description: `Đề do Gemini 2.5 Flash tạo (${params.level}) • Chủ đề: ${params.topic}${
        params.grammarFocus ? ` • Trọng tâm: ${params.grammarFocus}` : ''
      }.`,
      sourceType: 'ai',
      groups,
    });
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

/* ==================== 3. Mode 1: Extract from PDF (pdf-lib chunked) & Images ==================== */

function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function extractExamFromFiles(
  apiKey: string,
  params: {
    files: File[];
    pdfPageFrom?: number;
    pdfPageTo?: number;
    titleHint?: string;
    audioBlobId?: string;
    onProgress?: (msg: string) => void;
  }
): Promise<ExamSet> {
  if (params.files.length === 0) {
    throw new Error('Vui lòng chọn ít nhất 1 file ảnh hoặc PDF.');
  }

  const ai = createClient(apiKey);
  const allRawGroups: RawGroupFromAI[] = [];
  let suggestedTitle = params.titleHint?.trim() || '';

  const pdfFiles = params.files.filter(
    (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
  );
  const imageFiles = params.files.filter((f) => f.type.startsWith('image/'));

  const extractionInstruction = `Extract ALL TOEIC questions from the attached document/images into clean structured JSON.
RULES:
- Detect the exact TOEIC Part (1 to 7) accurately.
- Preserve original question numbers if visible.
- For Part 6 & 7: transcribe passages accurately in clean Markdown (preserve tables, email From/To/Subject headers, memos, footnotes, and blanks like [131] or markers [1][2][3][4]). Group questions sharing the same passage(s) into ONE QuestionGroup!
- For Part 2: ONLY populate optionA, optionB, optionC (omit optionD).
- If the answer key is NOT shown in the document, solve each question carefully as a 990 TOEIC expert and fill in correctAnswer + a concise Vietnamese explanation.
- Ignore watermarks, page numbers, website menus, and headers/footers.`;

  // 1) Process PDF files with client-side pdf-lib page slicing (max 4 pages/chunk)
  for (const pdfFile of pdfFiles) {
    params.onProgress?.(`Đang mở file PDF "${pdfFile.name}" bằng pdf-lib...`);
    const origBytes = await pdfFile.arrayBuffer();
    const srcDoc = await PDFDocument.load(origBytes, { ignoreEncryption: true });
    const totalPages = srcDoc.getPageCount();

    const startPage = Math.max(1, Math.min(totalPages, params.pdfPageFrom ?? 1));
    const endPage = Math.max(startPage, Math.min(totalPages, params.pdfPageTo ?? Math.min(totalPages, 8)));

    const PAGES_PER_CHUNK = 4;
    const totalChunks = Math.ceil((endPage - startPage + 1) / PAGES_PER_CHUNK);

    for (let c = 0; c < totalChunks; c++) {
      const from = startPage + c * PAGES_PER_CHUNK;
      const to = Math.min(endPage, from + PAGES_PER_CHUNK - 1);

      params.onProgress?.(
        `Đang tách trang PDF ${from}–${to} (Đợt ${c + 1}/${totalChunks}) và gửi AI đọc...`
      );

      const subDoc = await PDFDocument.create();
      const indices: number[] = [];
      for (let p = from; p <= to; p++) indices.push(p - 1);
      const copied = await subDoc.copyPages(srcDoc, indices);
      for (const page of copied) subDoc.addPage(page);

      const chunkBytes = await subDoc.save();
      const base64Pdf = arrayBufferToBase64(chunkBytes);

      try {
        const { response: res } = await generateWithFallback(
          ai,
          {
            contents: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: base64Pdf,
                },
              },
              { text: extractionInstruction },
            ],
            config: {
              responseMimeType: 'application/json',
              responseSchema: examGroupsResponseSchema,
              temperature: 0.1,
            },
          },
          'pdf_ocr'
        );

        const parsed = parseJsonSafe<{ suggestedTitle?: string; groups: RawGroupFromAI[] }>(
          res.text
        );
        if (!suggestedTitle && parsed.suggestedTitle) {
          suggestedTitle = parsed.suggestedTitle;
        }
        if (Array.isArray(parsed.groups)) {
          allRawGroups.push(...parsed.groups);
        }
      } catch (err) {
        throw new Error(`Lỗi khi đọc trang PDF ${from}–${to}: ${formatGeminiError(err)}`);
      }
    }
  }

  // 2) Process image files (batches of up to 4 images per request so Part 7 double/triple screenshots stay together!)
  if (imageFiles.length > 0) {
    const IMAGES_PER_CHUNK = 4;
    const totalChunks = Math.ceil(imageFiles.length / IMAGES_PER_CHUNK);

    for (let c = 0; c < totalChunks; c++) {
      const slice = imageFiles.slice(c * IMAGES_PER_CHUNK, (c + 1) * IMAGES_PER_CHUNK);
      params.onProgress?.(
        `AI đang bóc tách ảnh chụp (Đợt ${c + 1}/${totalChunks} — ${slice.length} ảnh)...`
      );

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      for (const img of slice) {
        const buf = await img.arrayBuffer();
        parts.push({
          inlineData: {
            mimeType: img.type || 'image/png',
            data: arrayBufferToBase64(buf),
          },
        });
      }
      parts.push({ text: extractionInstruction });

      try {
        const { response: res } = await generateWithFallback(
          ai,
          {
            contents: parts,
            config: {
              responseMimeType: 'application/json',
              responseSchema: examGroupsResponseSchema,
              temperature: 0.1,
            },
          },
          'pdf_ocr'
        );

        const parsed = parseJsonSafe<{ suggestedTitle?: string; groups: RawGroupFromAI[] }>(
          res.text
        );
        if (!suggestedTitle && parsed.suggestedTitle) {
          suggestedTitle = parsed.suggestedTitle;
        }
        if (Array.isArray(parsed.groups)) {
          allRawGroups.push(...parsed.groups);
        }
      } catch (err) {
        throw new Error(`Lỗi khi bóc tách ảnh đợt ${c + 1}: ${formatGeminiError(err)}`);
      }
    }
  }

  params.onProgress?.('Đang ghép và chuẩn hóa đề thi vào màn hình xem trước...');
  const groups = normalizeGroups(allRawGroups, `file_${Date.now()}`);

  if (groups.length === 0) {
    throw new Error(
      'AI không tìm thấy câu hỏi TOEIC nào trong file/ảnh đã tải lên. Hãy thử chọn ảnh rõ nét hơn hoặc kiểm tra lại khoảng trang PDF.'
    );
  }

  return buildExamSetFromGroups({
    title: suggestedTitle || `Đề trích xuất từ ${params.files[0].name}`,
    description: `Trích xuất từ ${params.files.length} tệp (${params.files
      .map((f) => f.name)
      .slice(0, 3)
      .join(', ')}) bằng Gemini 2.5 Flash.`,
    sourceType: 'file',
    groups,
    audioBlobId: params.audioBlobId,
  });
}

/* ==================== 4. Mode 2: Extract from Raw Pasted Text ==================== */

function splitTextIntoChunks(raw: string, maxChars = 6000): string[] {
  const cleaned = raw.trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const paragraphs = cleaned.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if ((current + '\n\n' + para).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export async function extractExamFromText(
  apiKey: string,
  params: {
    rawText: string;
    titleHint?: string;
    sourceType?: 'text' | 'url';
    onProgress?: (msg: string) => void;
  }
): Promise<ExamSet> {
  const trimmed = params.rawText.trim();
  if (trimmed.length < 30) {
    throw new Error('Nội dung văn bản quá ngắn để trích xuất câu hỏi TOEIC.');
  }

  const ai = createClient(apiKey);
  const chunks = splitTextIntoChunks(trimmed, 6000);
  const allRawGroups: RawGroupFromAI[] = [];
  let suggestedTitle = params.titleHint?.trim() || '';

  for (let i = 0; i < chunks.length; i++) {
    params.onProgress?.(
      `AI đang lọc rác và chuẩn hóa văn bản (Đợt ${i + 1}/${chunks.length})...`
    );

    const prompt = `Extract all TOEIC questions from the following raw text/markdown into structured JSON.
Ignore website navigation menus, ads, comments, login prompts, and cookie notices.
Preserve passages (Part 6/7) cleanly in Markdown and group questions belonging to the same passage together.
For Part 2 questions, ONLY include optionA, optionB, optionC (omit optionD).
If the answer key is missing, solve each question accurately and fill correctAnswer + concise Vietnamese explanation.

RAW CONTENT:
${chunks[i]}`;

    try {
      const { response: res } = await generateWithFallback(
        ai,
        {
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: examGroupsResponseSchema,
            temperature: 0.1,
          },
        },
        'text_extract'
      );

      const parsed = parseJsonSafe<{ suggestedTitle?: string; groups: RawGroupFromAI[] }>(
        res.text
      );
      if (!suggestedTitle && parsed.suggestedTitle) {
        suggestedTitle = parsed.suggestedTitle;
      }
      if (Array.isArray(parsed.groups)) {
        allRawGroups.push(...parsed.groups);
      }
    } catch (err) {
      throw new Error(`Lỗi chuẩn hóa đợt ${i + 1}: ${formatGeminiError(err)}`);
    }
  }

  params.onProgress?.('Đang hoàn thiện bộ đề để xem trước...');
  const groups = normalizeGroups(allRawGroups, `txt_${Date.now()}`);
  if (groups.length === 0) {
    throw new Error(
      'Không trích xuất được câu hỏi TOEIC hợp lệ từ văn bản. Hãy kiểm tra lại xem nội dung đã có câu hỏi và đáp án A/B/C/D chưa.'
    );
  }

  return buildExamSetFromGroups({
    title: suggestedTitle || 'Đề TOEIC trích xuất từ văn bản',
    description: `Chuẩn hóa từ văn bản (${chunks.length} đợt xử lý) bằng Gemini 2.5 Flash.`,
    sourceType: params.sourceType ?? 'text',
    groups,
  });
}

/* ==================== 5. Mode 4: Scrape Public URL via r.jina.ai ==================== */

export async function scrapeExamFromUrl(
  apiKey: string,
  params: {
    url: string;
    onProgress?: (msg: string) => void;
  }
): Promise<ExamSet> {
  const rawUrl = params.url.trim();
  if (!/^https?:\/\/.+/i.test(rawUrl)) {
    throw new Error('URL không hợp lệ. Hãy nhập đầy đủ đường dẫn bắt đầu bằng https:// hoặc http://');
  }

  params.onProgress?.('Đang cào nội dung sạch từ trang web qua r.jina.ai...');

  let markdown = '';
  try {
    const resp = await fetch(`https://r.jina.ai/${rawUrl}`, {
      headers: { Accept: 'text/plain' },
    });
    if (!resp.ok) {
      if (resp.status === 403 || resp.status === 401) {
        throw new Error(
          `Trang web chặn cào tự động (HTTP ${resp.status} / Cloudflare / yêu cầu đăng nhập). Mẹo nhanh: hãy copy text trên trang rồi dán sang Chế độ 2 (Dán văn bản), hoặc chụp ảnh màn hình và bấm Ctrl+V ở Chế độ 1!`
        );
      }
      throw new Error(
        `Không thể tải trang qua r.jina.ai (HTTP ${resp.status}). Hãy thử copy-paste sang Chế độ 2 hoặc dán ảnh ở Chế độ 1.`
      );
    }
    markdown = await resp.text();
  } catch (err) {
    if (err instanceof Error && err.message.includes('Chế độ')) {
      throw err;
    }
    throw new Error(
      'Không thể truy cập link này (lỗi CORS/mạng hoặc trang chặn bot). Gợi ý: hãy copy văn bản đề dán vào Chế độ 2, hoặc chụp màn hình Ctrl+V vào Chế độ 1.'
    );
  }

  if (markdown.trim().length < 80) {
    throw new Error(
      'Trang web trả về quá ít nội dung (có thể là trang SPA cần đăng nhập). Hãy copy văn bản sang Chế độ 2 hoặc chụp ảnh Ctrl+V sang Chế độ 1.'
    );
  }

  const host = (() => {
    try {
      return new URL(rawUrl).hostname;
    } catch {
      return 'web';
    }
  })();

  return extractExamFromText(apiKey, {
    rawText: markdown.slice(0, 24000),
    titleHint: `Đề TOEIC từ ${host}`,
    sourceType: 'url',
    onProgress: params.onProgress,
  });
}

/* ==================== 6. AI Tutor: Grammar Drills, Vocab Packs & Custom Lessons ==================== */

export async function generateTopicVocabPack(
  apiKey: string,
  params: {
    topic: string;
    level: '600' | '700' | '800+';
    count: number;
    existingWords?: string[];
    onProgress?: (msg: string) => void;
  }
): Promise<CoreVocabItem[]> {
  const safeCount = Math.max(8, Math.min(30, params.count));
  params.onProgress?.(`AI Gia sư đang soạn ${safeCount} từ vựng TOEIC ${params.level} chủ đề "${params.topic}"...`);

  const ai = createClient(apiKey);
  const avoidList = (params.existingWords ?? []).slice(0, 60).join(', ');

  const prompt = `Create ${safeCount} high-frequency authentic ETS TOEIC business vocabulary entries for target score ${params.level}.
Topic: "${params.topic}"
${avoidList ? `Avoid duplicating these already-known words: ${avoidList}` : ''}

For each item provide:
- word (single English headword or key business phrase)
- ipa (accurate US IPA transcription like /ˈstɪp.jə.leɪt/)
- pos (part of speech: n, v, adj, adv, phr)
- meaning (concise, natural Vietnamese business meaning)
- collocation (most frequent ETS TOEIC collocation phrase)
- example (1 authentic TOEIC-style business sentence using the word)`;

  try {
    const { response: res } = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: vocabPackSchema,
          temperature: 0.6,
        },
      },
      'vocab'
    );

    const parsed = parseJsonSafe<{
      items: Omit<CoreVocabItem, 'id' | 'topic' | 'isCustom' | 'createdAt'>[];
    }>(res.text);

    const now = Date.now();
    return (parsed.items ?? []).map((item, idx) => ({
      id: `ai_v_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      word: item.word.trim(),
      ipa: item.ipa.trim(),
      pos: item.pos.trim(),
      meaning: item.meaning.trim(),
      collocation: item.collocation.trim(),
      example: item.example.trim(),
      topic: params.topic.trim(),
      isCustom: true,
      createdAt: now,
    }));
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateCustomGrammarLesson(
  apiKey: string,
  params: {
    topicName: string;
    nextOrder: number;
    onProgress?: (msg: string) => void;
  }
): Promise<GrammarLesson> {
  params.onProgress?.(`AI Gia sư đang biên soạn bài giảng chuyên đề "${params.topicName}"...`);
  const ai = createClient(apiKey);

  const prompt = `You are a top Vietnamese TOEIC 990 instructor. Write a focused, high-yield TOEIC 800+ grammar/skill lesson in Vietnamese for the topic: "${params.topicName}".
Include:
- Clear summary explaining why ETS tests this topic
- 3 to 4 crisp keyFormulas (each with formula, practical Vietnamese note, and authentic ETS English example with [brackets] around the key structure)
- 2 to 3 classic ETS traps Vietnamese learners frequently fall into
- 3 realistic TOEIC Part 5 quickCheck questions (options A/B/C/D, correct letter, and concise Vietnamese explanation).`;

  try {
    const { response: res } = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: customLessonSchema,
          temperature: 0.4,
        },
      },
      'lesson'
    );

    const parsed = parseJsonSafe<{
      title: string;
      level: GrammarLesson['level'];
      frequency: string;
      estimatedMinutes: number;
      summary: string;
      keyFormulas: { formula: string; note: string; example: string }[];
      etsTraps: string[];
      quickCheck: {
        sentence: string;
        optionA: string;
        optionB: string;
        optionC: string;
        optionD: string;
        correct: 'A' | 'B' | 'C' | 'D';
        explanation: string;
      }[];
    }>(res.text);

    const now = Date.now();
    return {
      id: `ai_gr_${now}_${Math.random().toString(36).slice(2, 6)}`,
      order: params.nextOrder,
      title: parsed.title,
      level: parsed.level,
      frequency: parsed.frequency,
      estimatedMinutes: Math.max(4, Math.min(20, parsed.estimatedMinutes || 8)),
      summary: parsed.summary,
      keyFormulas: parsed.keyFormulas,
      etsTraps: parsed.etsTraps,
      quickCheck: (parsed.quickCheck ?? []).map((qc, idx) => ({
        id: `ai_qc_${now}_${idx}`,
        sentence: qc.sentence,
        options: {
          A: qc.optionA,
          B: qc.optionB,
          C: qc.optionC,
          D: qc.optionD,
        },
        correct: qc.correct,
        explanation: qc.explanation,
      })),
      isCustom: true,
      createdAt: now,
    };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function generateGrammarDrillExam(
  apiKey: string,
  params: {
    lessonTitle: string;
    lessonSummary: string;
    count?: number;
    level?: '600' | '700' | '800+';
    onProgress?: (msg: string) => void;
  }
): Promise<ExamSet> {
  return generateExamBatch(apiKey, {
    part: 5,
    level: params.level ?? '800+',
    topic: 'Business, Office, Finance, HR & Operations',
    count: params.count ?? 15,
    grammarFocus: `${params.lessonTitle} — ${params.lessonSummary}`,
    onProgress: params.onProgress,
  });
}

/* ==================== 7. Scrape & Extract Vocabulary from Public URL or Raw Text ==================== */

export async function extractVocabFromRawText(
  apiKey: string,
  params: {
    rawText: string;
    topicLabel: string;
    maxItems?: number;
    onProgress?: (msg: string) => void;
  }
): Promise<CoreVocabItem[]> {
  const cleaned = params.rawText.trim();
  if (cleaned.length < 15) {
    throw new Error('Nội dung văn bản quá ngắn để trích xuất từ vựng.');
  }

  const limit = Math.max(5, Math.min(40, params.maxItems ?? 35));
  params.onProgress?.(`Gemini AI đang bóc tách tối đa ${limit} từ vựng chuẩn TOEIC từ nội dung...`);

  const ai = createClient(apiKey);
  const prompt = `Extract up to ${limit} English TOEIC vocabulary words/phrases from the following raw web content or pasted study list.
Ignore website menus, navigation, ads, footer links, and duplicates.
For EVERY extracted word, enrich it cleanly if any field is missing:
- word: clean English headword or business phrase
- ipa: accurate US IPA transcription (e.g. /ˈstɪp.jə.leɪt/)
- pos: part of speech (n, v, adj, adv, phr)
- meaning: concise, accurate Vietnamese business meaning
- collocation: high-frequency ETS TOEIC collocation
- example: 1 natural TOEIC business example sentence

RAW CONTENT:
${cleaned.slice(0, 14000)}`;

  try {
    const { response: res } = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: vocabPackSchema,
          temperature: 0.2,
        },
      },
      'vocab'
    );

    const parsed = parseJsonSafe<{
      items: Omit<CoreVocabItem, 'id' | 'topic' | 'isCustom' | 'createdAt'>[];
    }>(res.text);

    const now = Date.now();
    const list = (parsed.items ?? []).map((item, idx) => ({
      id: `url_v_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      word: item.word.trim(),
      ipa: item.ipa.trim(),
      pos: item.pos.trim(),
      meaning: item.meaning.trim(),
      collocation: item.collocation.trim(),
      example: item.example.trim(),
      topic: params.topicLabel.trim() || 'Web Import',
      isCustom: true,
      createdAt: now,
    }));

    if (list.length === 0) {
      throw new Error('AI không tìm thấy từ vựng tiếng Anh hợp lệ trong nội dung đã cung cấp.');
    }
    return list;
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function scrapeVocabFromUrl(
  apiKey: string,
  params: {
    url: string;
    topicLabel?: string;
    onProgress?: (msg: string) => void;
  }
): Promise<CoreVocabItem[]> {
  const rawUrl = params.url.trim();
  if (!/^https?:\/\/.+/i.test(rawUrl)) {
    throw new Error('URL không hợp lệ. Vui lòng nhập đường dẫn bắt đầu bằng https:// hoặc http://');
  }

  params.onProgress?.('Đang tải nội dung trang từ vựng công khai qua r.jina.ai...');

  let text = '';
  try {
    const resp = await fetch(`https://r.jina.ai/${rawUrl}`, {
      headers: { Accept: 'text/plain' },
    });
    if (!resp.ok) {
      throw new Error(
        `Trang web chặn cào tự động hoặc yêu cầu đăng nhập (HTTP ${resp.status}). Mẹo: hãy mở trang đó trên trình duyệt, bôi đen Ctrl+A / Ctrl+C danh sách từ vựng rồi dán sang tab "Dán văn bản / Copy từ Web"!`
      );
    }
    text = await resp.text();
  } catch (err) {
    if (err instanceof Error && err.message.includes('Ctrl+C')) {
      throw err;
    }
    throw new Error(
      'Không tải được trang web này (chặn CORS / bắt đăng nhập). Hãy copy danh sách từ từ trình duyệt của bạn rồi dán sang tab "Dán văn bản / Copy từ Web"!'
    );
  }

  const host = (() => {
    try {
      return new URL(rawUrl).hostname.replace(/^www\./, '');
    } catch {
      return 'Web Import';
    }
  })();

  return extractVocabFromRawText(apiKey, {
    rawText: text,
    topicLabel: params.topicLabel?.trim() || `Web: ${host}`,
    maxItems: 35,
    onProgress: params.onProgress,
  });
}

/* ==================== 8. Phase 3: AI Error Explanation (with IndexedDB Cache) ==================== */

export async function explainQuestionWithAI(
  apiKey: string,
  params: {
    part: ToeicPart;
    question: Question;
    userWrongAnswer?: AnswerOption;
    passageTitle?: string;
    passages?: Passage[];
    audioScript?: AudioScriptLine[];
    forceRefresh?: boolean;
  }
): Promise<{ explanation: AIExplanation; fromCache: boolean }> {
  if (!params.forceRefresh) {
    const cached = await getCachedExplanation(params.question.id);
    if (cached) {
      recordAiCacheHit();
      return { explanation: cached, fromCache: true };
    }
  }

  const ai = createClient(apiKey);
  const economyMode = loadUserSettings().aiEconomyMode;
  const maxPassageChars = economyMode ? 1600 : 3500;

  const passageContext =
    params.passages && params.passages.length > 0
      ? `\nPASSAGE CONTEXT:\n${params.passages
          .map((p) => `[${p.label}]\n${p.content.slice(0, maxPassageChars)}`)
          .join('\n\n')}`
      : '';

  const scriptContext =
    params.audioScript && params.audioScript.length > 0
      ? `\nAUDIO SCRIPT:\n${params.audioScript
          .map((l) => `${l.speaker}: ${l.text}`)
          .join('\n')}`
      : '';

  const optionsText = [
    `(A) ${params.question.options.A}`,
    `(B) ${params.question.options.B}`,
    `(C) ${params.question.options.C}`,
    params.question.options.D !== undefined ? `(D) ${params.question.options.D}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `Bạn là giảng viên TOEIC 990 chuyên luyện mục tiêu 800+ cho học viên Việt Nam.
Hãy phân tích chi tiết câu hỏi TOEIC Part ${params.part} sau bằng TIẾNG VIỆT cực kỳ rõ ràng, sắc bén, thực chiến:
${passageContext}${scriptContext}

QUESTION #${params.question.number}:
${params.question.text}

OPTIONS:
${optionsText}

CORRECT ANSWER: (${params.question.correctAnswer})
USER SELECTED: ${params.userWrongAnswer ? `(${params.userWrongAnswer})` : 'Chưa chọn / đang xem lời giải'}

YÊU CẦU ĐẦU RA JSON:
1. errorTag: Chọn ĐÚNG 1 nhãn sát nhất trong enum cho phép.
2. trapAnalysis: Chỉ đích danh bẫy ngữ pháp / từ vựng / đồng âm / nhiễu thông tin khiến đáp án học viên chọn (${params.userWrongAnswer ?? 'nhiễu'}) bị sai và giải thích rõ tại sao (${params.question.correctAnswer}) đúng.
3. formulaAndTips: Công thức hoặc dấu hiệu nhận diện chốt nhanh trong dưới 15 giây để không bao giờ sai lặp lại.
4. translation: Dịch nghĩa tự nhiên, chính xác câu hỏi và/hoặc đoạn bằng chứng trong bài.
5. paraphrases: Liệt kê 1 đến 3 cặp từ vựng/Paraphrase đắt giá nhất trong câu/bài này (source: từ trong câu hỏi/đáp án, target: từ tương đương trong bài/đồng nghĩa ETS, meaning: nghĩa tiếng Việt).`;

  try {
    const { response: res } = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: explanationSchema,
          temperature: 0.25,
        },
      },
      'explain'
    );

    const parsed = parseJsonSafe<Omit<AIExplanation, 'cachedAt'>>(res.text);
    const explanation: AIExplanation = {
      errorTag: VALID_ERROR_TAGS.includes(parsed.errorTag)
        ? parsed.errorTag
        : 'Từ vựng & Collocation',
      trapAnalysis: parsed.trapAnalysis?.trim() || 'Không có dữ liệu phân tích bẫy.',
      formulaAndTips: parsed.formulaAndTips?.trim() || '',
      translation: parsed.translation?.trim() || '',
      paraphrases: Array.isArray(parsed.paraphrases) ? parsed.paraphrases : [],
      cachedAt: Date.now(),
    };

    await cacheExplanation(params.question.id, explanation);
    return { explanation, fromCache: false };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

/* ==================== 9. Phase 3: Multimodal Audio WAV -> Interactive Transcript ==================== */

const audioTranscriptSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: { type: Type.STRING },
          gender: { type: Type.STRING, enum: ['male', 'female'] },
          accent: { type: Type.STRING, enum: ['US', 'UK', 'AU', 'CA'] },
          text: { type: Type.STRING },
        },
        required: ['speaker', 'gender', 'text'],
      },
    },
  },
  required: ['lines'],
};

export async function extractTranscriptFromAudioWav(
  apiKey: string,
  params: {
    base64Wav: string;
    part: ToeicPart;
    groupId: string;
  }
): Promise<AudioScriptLine[]> {
  const ai = createClient(apiKey);
  const prompt = `Transcribe this TOEIC Part ${params.part} English audio segment accurately into speaker turns.
RULES:
- Split naturally by speaker turn (e.g., "Man", "Woman", "Speaker", or "Question" / "Response A" / "Response B" / "Response C" for Part 2).
- Identify speaker gender ("male" or "female") and accent ("US", "UK", "AU", or "CA").
- Keep each line concise (1–2 sentences) so the learner can click individual lines for Interactive Transcript and Dictation practice.
- Return strictly valid JSON.`;

  try {
    const { response: res } = await generateWithFallback(
      ai,
      {
        contents: [
          {
            inlineData: {
              mimeType: 'audio/wav',
              data: params.base64Wav,
            },
          },
          { text: prompt },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: audioTranscriptSchema,
          temperature: 0.1,
        },
      },
      'transcript'
    );

    const parsed = parseJsonSafe<{
      lines: {
        speaker: string;
        gender: 'male' | 'female';
        accent?: AccentType;
        text: string;
      }[];
    }>(res.text);

    const lines: AudioScriptLine[] = (parsed.lines ?? [])
      .filter((l) => l.text?.trim())
      .map((l, idx) => ({
        id: `${params.groupId}_tr_${Date.now()}_${idx}`,
        speaker: l.speaker?.trim() || 'Speaker',
        gender: l.gender === 'male' ? 'male' : 'female',
        accent: l.accent ?? 'US',
        text: l.text.trim(),
      }));

    if (lines.length === 0) {
      throw new Error('AI không nghe rõ lời thoại trong đoạn audio đã chọn.');
    }
    return lines;
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

/* ==================== 10. Phase 4: AI Weakness-Repair Exam Generator ==================== */

export async function generateWeaknessRepairExam(
  apiKey: string,
  params: {
    topErrorTags: { tag: ErrorTagType; count: number }[];
    count?: number;
    onProgress?: (msg: string) => void;
  }
): Promise<ExamSet> {
  const tags =
    params.topErrorTags.length > 0
      ? params.topErrorTags
      : [{ tag: 'Word Form' as ErrorTagType, count: 1 }];
  const tagSummary = tags.map((t) => `${t.tag} (${t.count} lần sai)`).join(', ');
  const safeCount = Math.max(10, Math.min(20, params.count ?? 15));

  params.onProgress?.(
    `AI đang soạn bộ ${safeCount} câu vá trực diện Top ${tags.length} lỗ hổng: ${tags.map((t) => t.tag).join(', ')}...`
  );

  const ai = createClient(apiKey);

  const prompt = `You are a senior ETS TOEIC 990 coach creating a laser-focused weakness-repair practice test (${safeCount} questions total) for a student aiming for 800+.

THE STUDENT'S TOP WEAKNESS ERROR TAGS:
${tagSummary}

DESIGN RULES:
1. Create ${safeCount} authentic ETS-style TOEIC questions that DIRECTLY drill and trap-test those exact error tags!
   - If tags include Word Form / Thì & Chia động từ / Giới từ & Liên từ / Từ vựng & Collocation -> generate sharp Part 5 sentences (1 group) and/or a Part 6 passage.
   - If tags include Suy luận (Inference) / Câu hỏi NOT/TRUE / Liên kết đa đoạn -> include a concise Part 7 reading group targeting those exact question types.
   - If tags include Bẫy đồng âm/Phát âm -> include Part 2 questions (ONLY optionA, optionB, optionC — omit optionD!) with full audioScript.
2. Every single question MUST include a complete Vietnamese \`explanation\` object whose \`errorTag\` matches one of the allowed enum values, clearly pointing out the trap and 10-second rule.
3. Return strictly valid JSON matching the schema.`;

  try {
    const { response: res } = await generateWithFallback(
      ai,
      {
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: examGroupsResponseSchema,
          temperature: 0.45,
        },
      },
      'weakness'
    );

    params.onProgress?.('Đang đóng gói đề vá điểm yếu vào Ngân hàng đề...');
    const parsed = parseJsonSafe<{ suggestedTitle?: string; groups: RawGroupFromAI[] }>(
      res.text
    );
    const groups = normalizeGroups(parsed.groups ?? [], `weak_${Date.now()}`);
    if (groups.length === 0) {
      throw new Error('AI không tạo được bài tập vá lỗi hợp lệ. Vui lòng thử lại.');
    }

    return buildExamSetFromGroups({
      title:
        parsed.suggestedTitle ||
        `Vá điểm yếu 800+: ${tags.map((t) => t.tag).join(' + ')}`,
      description: `Bài luyện tập cá nhân hóa do Gemini tạo xoáy sâu vào Top lỗi sai nhiều nhất: ${tagSummary}.`,
      sourceType: 'ai',
      groups,
    });
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}
