import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Play,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnswerOption,
  ExamSet,
  Question,
  QuestionGroup,
  ToeicPart,
} from '../types/toeic';

interface ExamPreviewEditorProps {
  draftExam: ExamSet;
  onCancel: () => void;
  onSaveOnly: (finalExam: ExamSet) => Promise<void>;
  onSaveAndStart: (finalExam: ExamSet) => Promise<void>;
}

export const ExamPreviewEditor: React.FC<ExamPreviewEditorProps> = ({
  draftExam,
  onCancel,
  onSaveOnly,
  onSaveAndStart,
}) => {
  const [title, setTitle] = useState(draftExam.title);
  const [category, setCategory] = useState<ExamSet['category']>(draftExam.category);
  const [durationMinutes, setDurationMinutes] = useState(draftExam.durationMinutes);
  const [groups, setGroups] = useState<QuestionGroup[]>(draftExam.groups);
  const [saving, setSaving] = useState(false);

  const totalQuestions = groups.reduce((acc, g) => acc + g.questions.length, 0);

  const updateGroup = (groupIdx: number, updater: (g: QuestionGroup) => QuestionGroup) => {
    setGroups((prev) => prev.map((g, i) => (i === groupIdx ? updater(g) : g)));
  };

  const deleteGroup = (groupIdx: number) => {
    setGroups((prev) => prev.filter((_, i) => i !== groupIdx));
  };

  const updateQuestion = (
    groupIdx: number,
    qIdx: number,
    updater: (q: Question) => Question
  ) => {
    updateGroup(groupIdx, (g) => ({
      ...g,
      questions: g.questions.map((q, i) => (i === qIdx ? updater(q) : q)),
    }));
  };

  const deleteQuestion = (groupIdx: number, qIdx: number) => {
    setGroups((prev) =>
      prev
        .map((g, i) =>
          i === groupIdx
            ? { ...g, questions: g.questions.filter((_, qi) => qi !== qIdx) }
            : g
        )
        .filter((g) => g.questions.length > 0)
    );
  };

  const buildFinalExam = (): ExamSet => {
    const parts = Array.from(new Set(groups.map((g) => g.part))).sort((a, b) => a - b);
    return {
      ...draftExam,
      title: title.trim() || 'Đề TOEIC mới',
      category,
      durationMinutes: Math.max(1, durationMinutes),
      parts: parts.length > 0 ? parts : [5],
      groups,
    };
  };

  const handleSave = async (andStart: boolean) => {
    if (groups.length === 0 || totalQuestions === 0) return;
    setSaving(true);
    try {
      const finalExam = buildFinalExam();
      if (andStart) {
        await onSaveAndStart(finalExam);
      } else {
        await onSaveOnly(finalExam);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/80 dark:bg-indigo-950/40 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Edit3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Xem trước &amp; Chỉnh sửa nhanh (Preview &amp; Quick Edit)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              AI đã trích xuất <b>{totalQuestions} câu hỏi</b> ({groups.length} nhóm). Hãy rà nhanh lỗi chính tả, đáp án đúng hoặc xóa câu lỗi trước khi lưu.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" /> Hủy bỏ
        </button>
      </div>

      {/* Exam Metadata Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
        <div className="md:col-span-6">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Tên bộ đề
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Phân loại
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExamSet['category'])}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="practice">Practice Drill</option>
            <option value="mini_test">Mini Test (Tính điểm ETS)</option>
            <option value="full_test">Full Test (Tính điểm ETS)</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Thời lượng (phút)
          </label>
          <input
            type="number"
            min={1}
            max={180}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value) || 1))}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-bold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Editable Groups & Questions */}
      <div className="space-y-4">
        {groups.map((group, gIdx) => (
          <div
            key={group.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={group.part}
                  onChange={(e) => {
                    const newPart = Number(e.target.value) as ToeicPart;
                    updateGroup(gIdx, (g) => ({
                      ...g,
                      part: newPart,
                      questions: g.questions.map((q) =>
                        newPart === 2
                          ? {
                              ...q,
                              options: { A: q.options.A, B: q.options.B, C: q.options.C },
                              correctAnswer: q.correctAnswer === 'D' ? 'A' : q.correctAnswer,
                            }
                          : {
                              ...q,
                              options: { ...q.options, D: q.options.D ?? '(D)' },
                            }
                      ),
                    }));
                  }}
                  className="rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300"
                >
                  {([1, 2, 3, 4, 5, 6, 7] as ToeicPart[]).map((p) => (
                    <option key={p} value={p}>
                      Part {p}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={group.passageTitle ?? ''}
                  onChange={(e) =>
                    updateGroup(gIdx, (g) => ({ ...g, passageTitle: e.target.value }))
                  }
                  placeholder="Tiêu đề nhóm câu hỏi..."
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 min-w-[200px]"
                />
              </div>

              <button
                type="button"
                onClick={() => deleteGroup(gIdx)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" /> Xóa nhóm
              </button>
            </div>

            {/* Editable Passages */}
            {group.passages && group.passages.length > 0 && (
              <div className="space-y-2.5">
                {group.passages.map((p, pIdx) => (
                  <div key={pIdx} className="space-y-1">
                    <div className="text-[11px] font-bold text-slate-500">
                      Đoạn văn #{pIdx + 1}: {p.label}
                    </div>
                    <textarea
                      rows={5}
                      value={p.content}
                      onChange={(e) =>
                        updateGroup(gIdx, (g) => ({
                          ...g,
                          passages: g.passages?.map((item, idx) =>
                            idx === pIdx ? { ...item, content: e.target.value } : item
                          ),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Audio script summary */}
            {group.audioScript && group.audioScript.length > 0 && (
              <details className="rounded-xl border border-sky-200 dark:border-sky-900/50 bg-sky-50/50 dark:bg-sky-950/20 px-3.5 py-2.5 text-xs">
                <summary className="cursor-pointer font-bold text-sky-700 dark:text-sky-300">
                  Audio Script ({group.audioScript.length} lượt thoại TTS — bấm để sửa)
                </summary>
                <div className="mt-2.5 space-y-2">
                  {group.audioScript.map((line, lIdx) => (
                    <div key={line.id} className="flex items-start gap-2">
                      <span className="shrink-0 rounded bg-sky-100 dark:bg-sky-900 px-2 py-1 text-[11px] font-bold text-sky-800 dark:text-sky-200">
                        {line.speaker}
                      </span>
                      <input
                        type="text"
                        value={line.text}
                        onChange={(e) =>
                          updateGroup(gIdx, (g) => ({
                            ...g,
                            audioScript: g.audioScript?.map((sl, idx) =>
                              idx === lIdx ? { ...sl, text: e.target.value } : sl
                            ),
                          }))
                        }
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </details>
            )}

            {/* Questions inside group */}
            <div className="space-y-3">
              {group.questions.map((q, qIdx) => {
                const optKeys: AnswerOption[] =
                  group.part === 2 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-slate-900 dark:bg-slate-700 px-2 py-0.5 text-xs font-bold text-white">
                          Câu #{q.number}
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đáp án đúng:
                          <select
                            value={q.correctAnswer}
                            onChange={(e) =>
                              updateQuestion(gIdx, qIdx, (cur) => ({
                                ...cur,
                                correctAnswer: e.target.value as AnswerOption,
                              }))
                            }
                            className="rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-200"
                          >
                            {optKeys.map((k) => (
                              <option key={k} value={k}>
                                {k}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteQuestion(gIdx, qIdx)}
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        title="Xóa câu này"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={q.text}
                      onChange={(e) =>
                        updateQuestion(gIdx, qIdx, (cur) => ({
                          ...cur,
                          text: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {optKeys.map((opt) => (
                        <div key={opt} className="flex items-center gap-1.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                              q.correctAnswer === opt
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {opt}
                          </span>
                          <input
                            type="text"
                            value={q.options[opt] ?? ''}
                            onChange={(e) =>
                              updateQuestion(gIdx, qIdx, (cur) => ({
                                ...cur,
                                options: { ...cur.options, [opt]: e.target.value },
                              }))
                            }
                            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Sticky Action Footer */}
      <div className="sticky bottom-16 md:bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-5 py-3.5 shadow-xl">
        <div className="text-xs text-slate-600 dark:text-slate-300">
          Tổng cộng: <b>{totalQuestions} câu hỏi</b> sẵn sàng lưu vào IndexedDB
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || totalQuestions === 0}
            onClick={() => void handleSave(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            Lưu vào Ngân hàng đề
          </button>
          <button
            type="button"
            disabled={saving || totalQuestions === 0}
            onClick={() => void handleSave(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Lưu &amp; Vào phòng thi ngay
          </button>
        </div>
      </div>
    </div>
  );
};
