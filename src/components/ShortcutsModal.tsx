import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['A', 'B', 'C', 'D'], desc: 'Chọn đáp án tương ứng (Part 2 chỉ nhận A, B, C)' },
  { keys: ['1', '2', '3', '4'], desc: 'Chọn nhanh đáp án A / B / C / D bằng phím số' },
  { keys: ['←', '→'], desc: 'Chuyển sang câu trước / câu tiếp theo' },
  { keys: ['Space'], desc: 'Phát / Dừng Audio (cho các câu Listening Part 1–4)' },
  { keys: ['J'], desc: 'Lùi lại 1 lượt thoại Audio và phát lại' },
  { keys: ['F'], desc: 'Gắn cờ (Flag) đánh dấu câu phân vân để xem lại' },
  { keys: ['Chuột phải'], desc: 'Gạch bỏ đáp án loại trừ (Strikethrough) trực tiếp trên phương án' },
  { keys: ['?'], desc: 'Mở / Đóng bảng phím tắt nhanh này' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Phím tắt Phòng thi Tốc độ cao
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 px-5 py-2">
          {SHORTCUTS.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 text-xs sm:text-sm">
                {s.desc}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-sm"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Đóng (Esc)
          </button>
        </div>
      </div>
    </div>
  );
};
