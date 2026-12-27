import type {
  AnswerOption,
  CoreVocabItem,
  ExamSet,
  Question,
} from '../types/toeic';
import { TOEIC_WORD_FAMILY_SEEDS } from '../data/wordFamilies';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizePosBucket(pos: string): string {
  const first = pos.toLowerCase().split('/')[0].trim();
  if (first.startsWith('n')) return 'n';
  if (first.startsWith('v')) return 'v';
  if (first.startsWith('adj')) return 'adj';
  if (first.startsWith('adv')) return 'adv';
  return 'other';
}

function matchCapitalization(sample: string, word: string): string {
  if (!sample || !word) return word;
  if (sample[0] === sample[0].toUpperCase() && sample[0] !== sample[0].toLowerCase()) {
    return word[0].toUpperCase() + word.slice(1);
  }
  return word;
}

/**
 * Inflects a distractor word gently to match the surface suffix of the matched target
 * so grammatical endings (-ed / -ing / -s) don't accidentally leak the answer!
 */
function alignSurfaceForm(
  distractorBase: string,
  targetBase: string,
  matchedSurface: string
): string {
  const tLow = targetBase.toLowerCase();
  const sLow = matchedSurface.toLowerCase();
  const d = distractorBase.trim();
  if (!d || d.includes(' ')) return matchCapitalization(matchedSurface, d);

  if (sLow === tLow) {
    return matchCapitalization(matchedSurface, d);
  }

  let out = d;
  if (sLow.endsWith('ing') && !tLow.endsWith('ing')) {
    if (d.endsWith('e') && !d.endsWith('ee')) out = d.slice(0, -1) + 'ing';
    else out = d + 'ing';
  } else if (sLow.endsWith('ed') && !tLow.endsWith('ed')) {
    if (d.endsWith('e')) out = d + 'd';
    else if (/[^aeiou]y$/i.test(d)) out = d.slice(0, -1) + 'ied';
    else out = d + 'ed';
  } else if (sLow.endsWith('s') && !tLow.endsWith('s')) {
    if (/(s|x|z|ch|sh)$/i.test(d)) out = d + 'es';
    else if (/[^aeiou]y$/i.test(d)) out = d.slice(0, -1) + 'ies';
    else out = d + 's';
  }

  return matchCapitalization(matchedSurface, out);
}

/**
 * Attempts to turn a CoreVocabItem's ETS example sentence into a clean Part 5 cloze question.
 */
function buildVocabClozeQuestion(
  item: CoreVocabItem,
  allPool: CoreVocabItem[],
  number: number
): Question | null {
  const sentence = item.example?.trim();
  const headword = item.word?.trim();
  if (!sentence || !headword) return null;

  // Match headword or simple regular inflections (e.g. stipulate -> stipulates/stipulated/stipulating)
  const stem = headword.includes(' ')
    ? escapeRegExp(headword)
    : headword.endsWith('e') && headword.length > 3
      ? `${escapeRegExp(headword.slice(0, -1))}(?:e|es|ed|ing)?`
      : headword.endsWith('y') && headword.length > 3
        ? `${escapeRegExp(headword.slice(0, -1))}(?:y|ies|ied|ying)?`
        : `${escapeRegExp(headword)}(?:s|es|ed|ing)?`;

  const regex = new RegExp(`\\b(${stem})\\b`, 'i');
  const match = sentence.match(regex);
  if (!match || match.index === undefined) return null;

  const matchedSurface = match[1];
  const blankedSentence =
    sentence.slice(0, match.index) +
    '_______' +
    sentence.slice(match.index + matchedSurface.length);

  const bucket = normalizePosBucket(item.pos);
  const isPhrase = headword.includes(' ');

  // Pick 3 distractors from the SAME part-of-speech bucket (and same phrase/single-word shape)
  const sameBucket = allPool.filter(
    (other) =>
      other.id !== item.id &&
      other.word.toLowerCase() !== headword.toLowerCase() &&
      normalizePosBucket(other.pos) === bucket &&
      other.word.includes(' ') === isPhrase
  );

  const fallbackPool = allPool.filter(
    (other) =>
      other.id !== item.id &&
      other.word.toLowerCase() !== headword.toLowerCase()
  );

  const candidatePool = sameBucket.length >= 3 ? sameBucket : fallbackPool;
  const pickedDistractors: CoreVocabItem[] = [];
  const usedForms = new Set<string>([matchedSurface.toLowerCase()]);

  for (const cand of shuffle(candidatePool)) {
    const surface = alignSurfaceForm(cand.word, headword, matchedSurface);
    if (usedForms.has(surface.toLowerCase())) continue;
    usedForms.add(surface.toLowerCase());
    pickedDistractors.push(cand);
    if (pickedDistractors.length === 3) break;
  }

  if (pickedDistractors.length < 3) return null;

  const rawChoices = shuffle([
    { text: matchedSurface, isCorrect: true, vocab: item },
    ...pickedDistractors.map((d) => ({
      text: alignSurfaceForm(d.word, headword, matchedSurface),
      isCorrect: false,
      vocab: d,
    })),
  ]);

  const letters: AnswerOption[] = ['A', 'B', 'C', 'D'];
  const correctIdx = rawChoices.findIndex((c) => c.isCorrect);
  const correctLetter = letters[correctIdx] ?? 'A';

  const distractorNotes = pickedDistractors
    .map((d) => `"${d.word}" (${d.meaning})`)
    .join('; ');

  return {
    id: `off_v5_${item.id}_${Date.now().toString(36).slice(-4)}_${number}`,
    number,
    text: blankedSentence,
    options: {
      A: rawChoices[0].text,
      B: rawChoices[1].text,
      C: rawChoices[2].text,
      D: rawChoices[3].text,
    },
    correctAnswer: correctLetter,
    explanation: {
      errorTag: 'Từ vựng & Collocation',
      trapAnalysis: `Đáp án đúng là "${matchedSurface}" (gốc: ${item.word} ${item.ipa} — ${item.meaning}). Các phương án nhiễu không hợp ngữ cảnh: ${distractorNotes}.`,
      formulaAndTips: `Cụm Collocation chuẩn ETS cần thuộc: "${item.collocation}" (Chủ đề: ${item.topic}).`,
      translation: `Câu hoàn chỉnh: "${sentence}"`,
      paraphrases: [
        {
          source: item.word,
          target: item.collocation,
          meaning: item.meaning,
        },
      ],
      cachedAt: Date.now(),
    },
  };
}

/**
 * Generates an unlimited 0-Token Offline Part 5 Vocabulary Cloze Exam directly from the 900-word bank!
 */
export function generateOfflineVocabPart5Exam(params: {
  allVocab: CoreVocabItem[];
  topic?: string;
  onlyUnmastered?: boolean;
  masteredIds?: string[];
  count: number;
}): ExamSet {
  const masteredSet = new Set(params.masteredIds ?? []);
  let scoped = params.allVocab;

  if (params.topic && params.topic !== 'Tất cả') {
    scoped = scoped.filter((v) => v.topic === params.topic);
  }
  if (params.onlyUnmastered) {
    const unmastered = scoped.filter((v) => !masteredSet.has(v.id));
    if (unmastered.length >= 5) scoped = unmastered;
  }

  const questions: Question[] = [];
  const shuffled = shuffle(scoped);

  for (const item of shuffled) {
    const q = buildVocabClozeQuestion(item, params.allVocab, questions.length + 1);
    if (q) questions.push(q);
    if (questions.length >= params.count) break;
  }

  // If unit was smaller than requested count, top up from remaining vocab
  if (questions.length < params.count) {
    const usedIds = new Set(shuffled.map((v) => v.id));
    for (const item of shuffle(params.allVocab)) {
      if (usedIds.has(item.id)) continue;
      const q = buildVocabClozeQuestion(item, params.allVocab, questions.length + 1);
      if (q) questions.push(q);
      if (questions.length >= params.count) break;
    }
  }

  const label =
    params.topic && params.topic !== 'Tất cả'
      ? params.topic
      : `Tổng hợp ${params.allVocab.length} từ vựng TOEIC`;

  return {
    id: `offline_vocab_p5_${Date.now()}`,
    title: `Part 5 Từ vựng Offline (${questions.length} câu) — ${label}`,
    description: `Đề đục lỗ Part 5 tự sinh 100% Offline (0 Token AI) từ câu ngữ cảnh thực tế & cụm Collocation của kho ${params.allVocab.length} từ TOEIC.`,
    sourceType: 'offline',
    category: 'practice',
    createdAt: Date.now(),
    parts: [5],
    durationMinutes: Math.max(4, Math.ceil(questions.length * 0.35)),
    groups: [
      {
        id: `grp_off_v5_${Date.now()}`,
        part: 5,
        passageTitle: `Part 5 Offline Vocabulary Cloze — ${label}`,
        questions,
      },
    ],
  };
}

/**
 * Generates an unlimited 0-Token Offline Word-Family (Danh / Động / Tính / Trạng từ) Part 5 Exam!
 */
export function generateOfflineWordFamilyExam(count: number): ExamSet {
  const safeCount = Math.max(5, Math.min(TOEIC_WORD_FAMILY_SEEDS.length, count));
  const picked = shuffle(TOEIC_WORD_FAMILY_SEEDS).slice(0, safeCount);
  const letters: AnswerOption[] = ['A', 'B', 'C', 'D'];
  const posLabels: Record<'noun' | 'verb' | 'adj' | 'adv', string> = {
    noun: 'Danh từ',
    verb: 'Động từ',
    adj: 'Tính từ',
    adv: 'Trạng từ',
  };

  const questions: Question[] = picked.map((seed, idx) => {
    const entries = shuffle([
      { form: 'noun' as const, text: seed.forms.noun },
      { form: 'verb' as const, text: seed.forms.verb },
      { form: 'adj' as const, text: seed.forms.adj },
      { form: 'adv' as const, text: seed.forms.adv },
    ]);

    const correctIdx = entries.findIndex((e) => e.form === seed.answerForm);
    const correctLetter = letters[correctIdx] ?? 'A';
    const ansWord = seed.forms[seed.answerForm];

    return {
      id: `off_wf_${seed.id}_${Date.now().toString(36).slice(-4)}`,
      number: idx + 1,
      text: seed.sentence,
      options: {
        A: entries[0].text,
        B: entries[1].text,
        C: entries[2].text,
        D: entries[3].text,
      },
      correctAnswer: correctLetter,
      explanation: {
        errorTag: 'Word Form',
        trapAnalysis: `${seed.ruleTip} Do đó chọn ${posLabels[seed.answerForm]} "${ansWord}" (gốc "${seed.root}" — ${seed.meaning}).`,
        formulaAndTips: `Bộ họ từ "${seed.root}": Danh từ (${seed.forms.noun}) • Động từ (${seed.forms.verb}) • Tính từ (${seed.forms.adj}) • Trạng từ (${seed.forms.adv}).`,
        translation: `Câu hoàn chỉnh: "${seed.sentence.replace('_______', ansWord)}"`,
        paraphrases: [
          {
            source: `${seed.forms.noun} (n) / ${seed.forms.adj} (adj)`,
            target: `${seed.forms.verb} (v) / ${seed.forms.adv} (adv)`,
            meaning: `Họ từ "${seed.root}": ${seed.meaning}`,
          },
        ],
        cachedAt: Date.now(),
      },
    };
  });

  return {
    id: `offline_wf_p5_${Date.now()}`,
    title: `Luyện Họ từ Word Form Offline (${questions.length} câu — 0 Token)`,
    description:
      'Bộ luyện phản xạ 5 giây phân biệt Danh / Động / Tính / Trạng từ trên 50 họ từ kinh điển của ETS — 100% Offline, không tốn Token AI.',
    sourceType: 'offline',
    category: 'practice',
    createdAt: Date.now(),
    parts: [5],
    durationMinutes: Math.max(4, Math.ceil(questions.length * 0.35)),
    groups: [
      {
        id: `grp_off_wf_${Date.now()}`,
        part: 5,
        passageTitle: 'Part 5 Word Family Speed Drill (Danh / Động / Tính / Trạng)',
        questions,
      },
    ],
  };
}

export function countAvailableOfflineClozeWords(allVocab: CoreVocabItem[]): number {
  let count = 0;
  for (const item of allVocab) {
    if (buildVocabClozeQuestion(item, allVocab, 1)) count += 1;
  }
  return count;
}
