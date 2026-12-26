import React from 'react';
import {
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  Flame,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { Flashcard, MistakeRecord, StudyProgress } from '../types/toeic';

interface RoadmapPreviewProps {
  progress: StudyProgress | null;
  attemptsCount: number;
}

export const RoadmapPhasePlaceholder: React.FC<RoadmapPreviewProps> = ({
  progress,
  attemptsCount,
}) => {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
          <CalendarDays className="h-3.5 w-3.5" />
          Triển khai đầy đủ ở Phase 4 theo SPEC.md
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
          Lộ trình 90 ngày Target 800+ & Biểu đồ Năng lực
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          Tiến độ học tập (`StudyProgress`) và lịch sử làm bài (`ExamAttempt`) đã bắt đầu được ghi nhận tự động vào IndexedDB ngay từ Phase 1. Phase 4 sẽ mở khóa Dashboard đầy đủ gồm 2 biểu đồ Recharts riêng biệt (Điểm ETS Mini/Full Test vs. Tốc độ & Độ chính xác từng Part), Streak Freeze (2 lượt/tháng), Micro-session 10 phút và lịch 3 giai đoạn tách biệt Thứ thực tế T2–CN.
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
            <div className="text-xs text-slate-500">Ngày hiện tại</div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              Ngày {progress?.currentDay ?? 1} / 90
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Flame className="h-3.5 w-3.5 text-orange-500" /> Streak Freeze còn lại
            </div>
            <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
              {progress?.streakFreezesLeft ?? 2} lượt / tháng
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
            <div className="text-xs text-slate-500">Bài đã hoàn thành</div>
            <div className="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {attemptsCount} bài
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MistakesPreviewProps {
  mistakes: MistakeRecord[];
  flashcards: Flashcard[];
  onGoToTactics: () => void;
}

export const MistakesPhasePlaceholder: React.FC<MistakesPreviewProps> = ({
  mistakes,
  flashcards,
  onGoToTactics,
}) => {
  const dueCount = flashcards.filter((c) => c.nextReviewAt <= Date.now()).length;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-950/60 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          Triển khai giao diện ôn tập đầy đủ ở Phase 4 theo SPEC.md
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
          Sổ tay Lỗi sai & Flashcard Paraphrase SRS
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          Ngay từ Phase 1, mọi câu bạn làm sai trong phòng thi (kèm ngữ cảnh, tranh Part 1, mốc audio, ghi chú cá nhân) và các cặp Paraphrase bạn bấm lưu từ Cẩm nang 800+ đều đang được lưu thật vào IndexedDB!
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/50 p-4">
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              Câu sai đã tự động ghi nhận
            </div>
            <div className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">
              {mistakes.length}
            </div>
          </div>
          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/50 p-4">
            <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Tổng Flashcard SRS đã lưu
            </div>
            <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {flashcards.length}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/50 p-4">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              Thẻ cần ôn hôm nay
            </div>
            <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {dueCount}
            </div>
          </div>
        </div>

        {/* Live preview of saved flashcards & mistakes */}
        {flashcards.length > 0 && (
          <div className="mt-6 space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-indigo-500" />
              Các Flashcard Paraphrase bạn vừa lưu ({flashcards.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {flashcards.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-3.5 py-2.5 text-xs"
                >
                  <div className="font-bold text-slate-900 dark:text-white">
                    {c.sourcePhrase} ≈{' '}
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {c.targetPhrase}
                    </span>
                  </div>
                  <div className="mt-0.5 text-emerald-700 dark:text-emerald-400">
                    {c.meaning}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {mistakes.length > 0 && (
          <div className="mt-6 space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <BookOpenCheck className="h-4 w-4 text-rose-500" />
              Câu sai vừa lưu trong IndexedDB ({mistakes.length})
            </h2>
            <div className="space-y-2">
              {mistakes.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-rose-600 dark:text-rose-400 mr-2">
                      Part {m.part} • #{m.questionSnapshot.number}
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {m.questionSnapshot.text.slice(0, 90)}
                      {m.questionSnapshot.text.length > 90 ? '...' : ''}
                    </span>
                    {m.personalNote && (
                      <div className="mt-1 text-amber-700 dark:text-amber-300">
                        Ghi chú: {m.personalNote}
                      </div>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px]">
                    Chọn ({m.userWrongAnswer}) → Đúng ({m.questionSnapshot.correctAnswer})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {flashcards.length === 0 && (
          <div className="mt-5">
            <button
              type="button"
              onClick={onGoToTactics}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Qua Cẩm nang 800+ lưu thử vài cặp Paraphrase
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
