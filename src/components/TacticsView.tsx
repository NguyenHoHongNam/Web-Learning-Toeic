import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Search,
  ShieldAlert,
  Target,
  Timer,
  Volume2,
  Zap,
} from 'lucide-react';
import type { Flashcard, ToeicPart } from '../types/toeic';
import {
  CONJUNCTION_PREP_TABLE,
  ETS_PARAPHRASES,
  PART_TACTICS,
  WORD_FORM_TABLE,
  type EtsParaphraseEntry,
} from '../data/toeicTactics';
import {
  EXAM_120M_TIMELINE,
  PART_COMBAT_PLAYBOOK,
  PRE_EXAM_24H_CHECKLIST,
  PSYCHOLOGY_PROTOCOLS,
  type TriggerBadge,
} from '../data/examPlaybook';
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

type TacticsSubTab = 'parts' | 'exam200' | 'grammar' | 'paraphrases';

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
  const [triggerFilter, setTriggerFilter] = useState<'all' | TriggerBadge>('all');
  const [checkedPreExam, setCheckedPreExam] = useState<Record<number, boolean>>({});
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
  const combat = PART_COMBAT_PLAYBOOK[selectedPart];

  const totalTriggersCount = useMemo(
    () =>
      Object.values(PART_COMBAT_PLAYBOOK).reduce(
        (sum, item) => sum + item.instantTriggers.length,
        0
      ),
    []
  );

  const filteredTriggers = useMemo(() => {
    if (triggerFilter === 'all') return combat.instantTriggers;
    return combat.instantTriggers.filter((t) => t.badge === triggerFilter);
  }, [combat, triggerFilter]);

  const badgeStyle = (badge: TriggerBadge) => {
    if (badge === 'chot_ngay') {
      return {
        card: 'border-emerald-300/90 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/20',
        pill: 'bg-emerald-600 text-white',
      };
    }
    if (badge === 'loai_ngay') {
      return {
        card: 'border-rose-300/90 dark:border-rose-800/80 bg-rose-50/50 dark:bg-rose-950/20',
        pill: 'bg-rose-600 text-white',
      };
    }
    return {
      card: 'border-indigo-300/90 dark:border-indigo-800/80 bg-indigo-50/50 dark:bg-indigo-950/25',
      pill: 'bg-indigo-600 text-white',
    };
  };

  return (
    <div className="space-y-5">
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Sổ tay Thực chiến 200 Câu — {totalTriggersCount} Phản xạ Chốt nhanh &amp; {ETS_PARAPHRASES.length} Paraphrase
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Cẩm nang Chiến thuật &amp; Tâm lý Phòng thi 800+
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Quy tắc nhìn/nghe thấy là khoanh hoặc loại ngay cho từng Part 1–7, bản đồ chia 120 phút cho 200 câu và 5 nguyên tắc giữ tâm lý vững vàng khi vào phòng thi.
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
          <Zap className="h-4 w-4" />
          Phản xạ Part 1–7 ({totalTriggersCount})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('exam200')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            subTab === 'exam200'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <Brain className="h-4 w-4" />
          Thực chiến 200 câu &amp; Tâm lý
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
          Word Form &amp; Liên từ / Giới từ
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
          {ETS_PARAPHRASES.length} Paraphrase ETS
        </button>
      </div>

      {/* ==================== TAB 1: PART 1–7 INSTANT-TRIGGER COMBAT PLAYBOOK ==================== */}
      {subTab === 'parts' && (
        <div className="space-y-4">
          {/* Part selector */}
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {([1, 2, 3, 4, 5, 6, 7] as ToeicPart[]).map((p) => {
              const c = PART_COMBAT_PLAYBOOK[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setSelectedPart(p);
                    setTriggerFilter('all');
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    selectedPart === p
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                  }`}
                >
                  Part {p}{' '}
                  <span className="opacity-80 font-normal">({c.questionCount}c)</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-5">
            {/* Header + Room KPIs */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {partGuide.section} • {combat.questionRange} ({combat.questionCount} câu)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950/60 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    <Target className="h-3 w-3" />
                    KPI 800+: {combat.target800ScoreGoal}
                  </span>
                </div>
                <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                  {partGuide.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  ⏱ Ngân sách phòng thi: <b>{combat.roomTimeBudget}</b>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Clock className="h-3.5 w-3.5" />
                  {partGuide.targetSpeedLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Báo vàng: &gt; {partGuide.softAlertSeconds}s
                </span>
              </div>
            </div>

            {/* Mindset Mantra */}
            <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50 via-sky-50/70 to-indigo-50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-indigo-950/40 p-3.5 sm:p-4 flex items-start gap-3">
              <Brain className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                <span className="font-extrabold text-indigo-700 dark:text-indigo-300">
                  Tâm thế phòng thi Part {selectedPart}:{' '}
                </span>
                {combat.mindsetMantra}
              </div>
            </div>

            {/* Step-by-step second-by-second execution flow */}
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                <Timer className="h-3.5 w-3.5 text-indigo-500" />
                Quy trình từng giây khi đối mặt Part {selectedPart}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {combat.executionFlow.map((flow, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 dark:bg-indigo-600 text-[11px] font-black text-white">
                        {idx + 1}
                      </span>
                      <span className="rounded-md bg-indigo-100 dark:bg-indigo-950/70 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                        {flow.duration}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {flow.step}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {flow.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* INSTANT-TRIGGER RULES ("NHÌN / NGHE THẤY LÀ KHOANH LUÔN!") */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                    <Zap className="h-4 w-4 text-amber-500 fill-amber-400" />
                    Bảng Phản xạ “Thấy / Nghe là Khoanh hoặc Loại Ngay” ({combat.instantTriggers.length} quy tắc)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Học thuộc phản xạ điều kiện này để gặp đúng tín hiệu là chốt trong tích tắc không cần phân vân.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${combat.instantTriggers.length})` },
                      { id: 'chot_ngay', label: '⚡ Chốt ngay' },
                      { id: 'loai_ngay', label: '🚫 Loại ngay' },
                      { id: 'meo_800', label: '🎯 Mẹo 800+' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTriggerFilter(f.id)}
                      className={`rounded-lg px-2.5 py-1 font-bold transition-colors ${
                        triggerFilter === f.id
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {filteredTriggers.map((rule, idx) => {
                  const st = badgeStyle(rule.badge);
                  return (
                    <div
                      key={rule.id}
                      className={`rounded-xl border p-3.5 sm:p-4 space-y-2 ${st.card}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-extrabold ${st.pill}`}>
                          #{idx + 1} • {rule.badgeLabel}
                        </span>
                      </div>

                      <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                        👁 / 🎧 Gặp dấu hiệu: {rule.signal}
                      </div>

                      <div className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                        <span className="font-extrabold text-indigo-700 dark:text-indigo-300">
                          👉 Hành động ngay:{' '}
                        </span>
                        {rule.action}
                      </div>

                      <div className="rounded-lg bg-white/85 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        <span className="font-bold text-slate-900 dark:text-white">Ví dụ thực chiến: </span>
                        {rule.example}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Classic Traps Summary */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-2.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                Tóm tắt Bẫy kinh điển ETS &amp; Cách né nhanh
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {partGuide.classicTraps.map((t, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3.5"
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

      {/* ==================== TAB 2: 200-QUESTION 120-MINUTE SURVIVAL & PSYCHOLOGY ==================== */}
      {subTab === 'exam200' && (
        <div className="space-y-5">
          {/* Score Reality Banner (kills perfectionism anxiety!) */}
          <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-0.5 text-xs font-bold text-emerald-300">
                  <Target className="h-3.5 w-3.5" />
                  Sự thật giải tỏa 90% áp lực phòng thi
                </span>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  Đạt 800+ TOEIC: Bạn ĐƯỢC PHÉP sai tới 34–38 câu!
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Đừng hoảng khi gặp câu 950-level đánh đố! Chỉ cần giữ vững KPI <b>~84/100 Listening (≈ 440–455đ)</b> + <b>~78/100 Reading (≈ 375–395đ)</b> là bạn đã chắc tay <b>815–850+ điểm</b>. Chiến thắng 200 câu không phải là làm đúng mọi câu khó, mà là <b>không bị mất bình tĩnh để rớt các câu trung bình</b>.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 shrink-0">
                <div className="rounded-xl bg-white/10 border border-white/10 p-3 text-center">
                  <div className="text-[11px] text-indigo-200">Listening KPI</div>
                  <div className="text-lg font-black text-sky-300">≥ 84/100</div>
                  <div className="text-[10px] text-slate-300">≈ 440–455đ</div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/10 p-3 text-center">
                  <div className="text-[11px] text-indigo-200">Reading KPI</div>
                  <div className="text-lg font-black text-emerald-300">≥ 78/100</div>
                  <div className="text-[10px] text-slate-300">≈ 375–395đ</div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/10 p-3 text-center">
                  <div className="text-[11px] text-indigo-200">Quỹ sai cho phép</div>
                  <div className="text-lg font-black text-amber-300">~35 câu</div>
                  <div className="text-[10px] text-slate-300">Vẫn 820+!</div>
                </div>
              </div>
            </div>
          </div>

          {/* 120-Minute Blueprint Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <Clock className="h-4 w-4 text-indigo-500" />
                Bản đồ Chia giờ Vàng 120 Phút — 200 Câu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bám đúng các cột mốc đồng hồ này trong phòng thi để không bao giờ bị hụt giờ 15 câu đoạn ba cuối cùng.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[660px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70">
                    <th className="p-2.5 font-bold">Mốc giờ</th>
                    <th className="p-2.5 font-bold">Phần thi</th>
                    <th className="p-2.5 font-bold">Câu số</th>
                    <th className="p-2.5 font-bold text-emerald-700 dark:text-emerald-400">KPI Đúng 800+</th>
                    <th className="p-2.5 font-bold">Mệnh lệnh thực chiến</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {EXAM_120M_TIMELINE.map((row) => (
                    <tr key={row.phase} className="align-top">
                      <td className="p-2.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                        {row.clockRange}
                      </td>
                      <td className="p-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {row.partLabel}
                      </td>
                      <td className="p-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {row.questions}
                      </td>
                      <td className="p-2.5 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {row.targetCorrect800}
                      </td>
                      <td className="p-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {row.keyAction}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5 Ironclad Psychology Protocols */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3.5">
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-rose-500" />
                5 Quy tắc Thép giữ Tâm lý “Máu lạnh” suốt 200 Câu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kịch bản xử lý sẵn cho 5 tình huống tâm lý dễ gây sập điểm nhất trong phòng thi thật.
              </p>
            </div>

            <div className="space-y-3">
              {PSYCHOLOGY_PROTOCOLS.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2"
                >
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {p.title}
                  </div>
                  <div className="text-xs text-rose-700 dark:text-rose-300">
                    <b>⚠ Khi gặp tình huống:</b> {p.triggerSituation}
                  </div>
                  <div className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    <b className="text-emerald-700 dark:text-emerald-400">✅ Xử lý tức thì: </b>
                    {p.immediateFix}
                  </div>
                  <div className="rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-900/50 px-3 py-2 text-xs text-indigo-900 dark:text-indigo-200">
                    <b>💡 Tại sao cứu điểm cực mạnh:</b> {p.whyItSavesPoints}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Pre-Exam 24h Checklist */}
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3">
            <div>
              <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Checklist 24 Giờ Trước Giờ G (Bấm tích khi chuẩn bị thi thật)
              </h3>
            </div>
            <div className="space-y-2.5">
              {PRE_EXAM_24H_CHECKLIST.map((item, idx) => {
                const done = Boolean(checkedPreExam[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setCheckedPreExam((prev) => ({ ...prev, [idx]: !prev[idx] }))
                    }
                    className={`w-full text-left rounded-xl border p-3.5 transition-all flex items-start gap-3 ${
                      done
                        ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-indigo-300'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        done
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {done && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="space-y-0.5 text-xs">
                      <div className="font-extrabold text-indigo-700 dark:text-indigo-300">
                        {item.timing}
                      </div>
                      <div
                        className={`text-xs sm:text-sm font-semibold ${
                          done
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.task}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        → {item.reason}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: WORD FORM + CONJUNCTIONS VS PREPOSITIONS ==================== */}
      {subTab === 'grammar' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Bảng Hậu tố &amp; Vị trí Word Form (Chốt Part 5 trong 5–10 giây)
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

      {/* ==================== TAB 4: 216 CLASSIC ETS PARAPHRASES ==================== */}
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
