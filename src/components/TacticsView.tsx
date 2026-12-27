import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Check,
  Clock,
  Layers,
  Plus,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { Flashcard, ToeicPart } from '../types/toeic';
import {
  CONJUNCTION_PREP_TABLE,
  ETS_PARAPHRASES,
  PART_TACTICS,
  WORD_FORM_TABLE,
  type EtsParaphraseEntry,
} from '../data/toeicTactics';
import { speakSingleText } from '../utils/ttsEngine';

interface TacticsViewProps {
  savedFlashcards: Flashcard[];
  onSaveParaphraseToSrs: (entry: {
    sourcePhrase: string;
    targetPhrase: string;
    meaning: string;
    contextSentence?: string;
  }) => Promise<void>;
  compact?: boolean;
}

type TacticsSubTab = 'parts' | 'grammar' | 'paraphrases';

const PARAPHRASE_CATEGORIES = [
  'Tất cả',
  'Office & HR',
  'Business & Contracts',
  'Travel & Events',
  'Finance & Billing',
  'Operations & Logistics',
  'Notices & Customer Service',
  'Part 7 Reading Signals',
] as const;

export const TacticsView: React.FC<TacticsViewProps> = ({
  savedFlashcards,
  onSaveParaphraseToSrs,
  compact = false,
}) => {
  const [subTab, setSubTab] = useState<TacticsSubTab>('parts');
  const [selectedPart, setSelectedPart] = useState<ToeicPart>(5);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [savingId, setSavingId] = useState<string | null>(null);

  const savedSourceSet = useMemo(
    () => new Set(savedFlashcards.map((f) => f.sourcePhrase.toLowerCase())),
    [savedFlashcards]
  );

  const filteredParaphrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ETS_PARAPHRASES.filter((item) => {
      if (selectedCategory !== 'Tất cả' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.source.toLowerCase().includes(q) ||
        item.target.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const handleSaveCard = async (entry: EtsParaphraseEntry) => {
    setSavingId(entry.id);
    try {
      await onSaveParaphraseToSrs({
        sourcePhrase: entry.source,
        targetPhrase: entry.target,
        meaning: entry.meaning,
        contextSentence: entry.example,
      });
    } finally {
      setSavingId(null);
    }
  };

  const partGuide = PART_TACTICS[selectedPart];

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <BookMarked className="h-3.5 w-3.5" />
              Cẩm nang Offline — Sẵn sàng mọi lúc
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Cẩm nang Chiến thuật TOEIC 800+
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Mẹo né bẫy từng Part, bảng công thức Word Form / Liên từ – Giới từ và {ETS_PARAPHRASES.length} cặp Paraphrase kinh điển của ETS.
            </p>
          </div>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('parts')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'parts'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Chiến thuật Part 1–7
        </button>
        <button
          type="button"
          onClick={() => setSubTab('grammar')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'grammar'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="h-4 w-4" />
          Word Form & Liên từ / Giới từ
        </button>
        <button
          type="button"
          onClick={() => setSubTab('paraphrases')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'paraphrases'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <BookMarked className="h-4 w-4" />
          {ETS_PARAPHRASES.length} Cặp Paraphrase ETS
        </button>
      </div>

      {/* TAB 1: Part 1-7 Tactics */}
      {subTab === 'parts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3, 4, 5, 6, 7] as ToeicPart[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPart(p)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                  selectedPart === p
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                Part {p}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {partGuide.section}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {partGuide.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Clock className="h-3.5 w-3.5" />
                  Định mức: {partGuide.targetSpeedLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Cảnh báo vàng: &gt; {partGuide.softAlertSeconds}s
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                3 Quy tắc vàng (Pre-Part Briefing)
              </h3>
              <div className="grid grid-cols-1 gap-2.5">
                {partGuide.briefingBullets.map((b, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 p-3 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{b}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Chiến thuật thực chiến
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {partGuide.coreStrategy.map((line, i) => (
                  <li key={i} className="leading-relaxed">
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-2.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Bẫy kinh điển ETS & Cách né
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {partGuide.classicTraps.map((t, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-3.5"
                  >
                    <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      Bẫy: {t.trap}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Cách né:{' '}
                      </span>
                      {t.howToBeat}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Word Form + Conjunctions vs Prepositions */}
      {subTab === 'grammar' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Bảng Hậu tố & Vị trí Word Form (Chốt Part 5 trong 5–10 giây)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Khi 4 đáp án cùng gốc từ, chỉ soi 2 từ liền trước và liền sau chỗ trống — tuyệt đối không dịch cả câu.
            </p>
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70">
                  <th className="p-3 font-semibold text-slate-900 dark:text-white">Từ loại</th>
                  <th className="p-3 font-semibold text-slate-900 dark:text-white">Đuôi nhận diện</th>
                  <th className="p-3 font-semibold text-slate-900 dark:text-white">Vị trí đứng trong câu</th>
                  <th className="p-3 font-semibold text-slate-900 dark:text-white">Ví dụ hay thi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {WORD_FORM_TABLE.map((row) => (
                  <tr key={row.type} className="align-top">
                    <td className="p-3 font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                      {row.type}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {row.suffixes.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 space-y-1 text-slate-700 dark:text-slate-300">
                      {row.positions.map((pos) => (
                        <div key={pos}>• {pos}</div>
                      ))}
                    </td>
                    <td className="p-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {row.examples.join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Bảng Liên từ (+ S + V) vs. Giới từ (+ N / V-ing)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Nhìn ngay sau chỗ trống: có Động từ chia thì → chọn Liên từ; chỉ có Cụm danh từ / V-ing → chọn Giới từ.
            </p>
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70">
                  <th className="p-3 font-semibold">Ý nghĩa</th>
                  <th className="p-3 font-semibold text-indigo-700 dark:text-indigo-300">Liên từ (+ Mệnh đề)</th>
                  <th className="p-3 font-semibold text-emerald-700 dark:text-emerald-300">Giới từ (+ Danh từ / V-ing)</th>
                  <th className="p-3 font-semibold">Ví dụ chuẩn ETS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {CONJUNCTION_PREP_TABLE.map((row) => (
                  <tr key={row.meaning} className="align-top">
                    <td className="p-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {row.meaning}
                    </td>
                    <td className="p-3 font-medium text-indigo-700 dark:text-indigo-300">
                      {row.conjunctionClause}
                    </td>
                    <td className="p-3 font-medium text-emerald-700 dark:text-emerald-300">
                      {row.prepositionPhrase}
                    </td>
                    <td className="p-3 text-xs italic text-slate-600 dark:text-slate-400">
                      “{row.example}”
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: 108 Classic ETS Paraphrases */}
      {subTab === 'paraphrases' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh cụm từ tiếng Anh hoặc nghĩa tiếng Việt..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 pl-9 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 self-center">
              Hiển thị <b>{filteredParaphrases.length}</b> / {ETS_PARAPHRASES.length} cặp
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PARAPHRASE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-2'} gap-3`}>
            {filteredParaphrases.map((item) => {
              const isSaved = savedSourceSet.has(item.source.toLowerCase());
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {item.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakSingleText(`${item.source}. ${item.target}`)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                        title="Nghe phát âm cụm từ"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.source}
                      </span>
                      <span className="text-indigo-500 font-bold">≈</span>
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">
                        {item.target}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {item.meaning}
                    </div>
                    <p className="mt-1.5 text-xs italic text-slate-500 dark:text-slate-400">
                      “{item.example}”
                    </p>
                  </div>

                  <div className="mt-3 flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <button
                      type="button"
                      disabled={isSaved || savingId === item.id}
                      onClick={() => handleSaveCard(item)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isSaved
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Đã lưu vào SRS
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Lưu vào Flashcard SRS
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
