import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  HardDrive,
  Upload,
  X,
} from 'lucide-react';
import type { TextOnlyBackupPayload } from '../types/toeic';
import { exportTextBackup, importTextBackup } from '../db/storage';

interface BackupModalProps {
  stats: {
    exams: number;
    attempts: number;
    mistakes: number;
    flashcards: number;
    customVocab: number;
    customLessons: number;
  };
  onImported: () => Promise<void>;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  stats,
  onImported,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleExport = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const payload = await exportTextBackup();
      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const sizeKb = Math.max(1, Math.round(blob.size / 1024));
      const today = new Date().toISOString().slice(0, 10);

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `toeic-800-backup-${today}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatusMsg({
        type: 'ok',
        text: `Đã xuất file sao lưu an toàn (${sizeKb} KB — chỉ dữ liệu văn bản, không kèm file MP3/Ảnh nặng để chống tràn RAM).`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lỗi khi xuất file sao lưu.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (file: File) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<TextOnlyBackupPayload>;

      if (
        !parsed ||
        typeof parsed !== 'object' ||
        (!Array.isArray(parsed.exams) &&
          !Array.isArray(parsed.flashcards) &&
          !Array.isArray(parsed.mistakes))
      ) {
        throw new Error(
          'File JSON không đúng định dạng sao lưu của ứng dụng TOEIC 800+.'
        );
      }

      const payload: TextOnlyBackupPayload = {
        version: parsed.version ?? 2,
        exportedAt: parsed.exportedAt ?? Date.now(),
        exams: Array.isArray(parsed.exams) ? parsed.exams : [],
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
        explanations: Array.isArray(parsed.explanations) ? parsed.explanations : [],
        studyProgress: parsed.studyProgress ?? {
          startDate: new Date().toISOString().slice(0, 10),
          currentDay: 1,
          streak: 0,
          streakFreezesLeft: 2,
          completedDays: {},
        },
        customVocab: Array.isArray(parsed.customVocab) ? parsed.customVocab : [],
        customLessons: Array.isArray(parsed.customLessons) ? parsed.customLessons : [],
      };

      await importTextBackup(payload);
      await onImported();

      const examsWithMedia = payload.exams.filter(
        (e) => e.audioBlobId || e.groups.some((g) => g.imageBlobId)
      ).length;

      setStatusMsg({
        type: 'ok',
        text: `Khôi phục thành công ${payload.exams.length} đề thi, ${payload.attempts.length} lịch sử bài làm, ${payload.mistakes.length} câu lỗi sai, ${payload.flashcards.length} Flashcard SRS!${
          examsWithMedia > 0
            ? ` Lưu ý: Có ${examsWithMedia} đề có gắn file MP3/Ảnh cục bộ — nếu chuyển sang máy mới, hãy bấm nút "Gắn lại MP3" ngay trên thẻ đề đó.`
            : ''
        }`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'File JSON bị lỗi hoặc không hợp lệ.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Sao lưu &amp; Khôi phục dữ liệu Local-First
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đồng bộ tiến độ 90 ngày giữa Máy tính &amp; Điện thoại bằng file JSON siêu nhẹ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Local IndexedDB Summary */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <HardDrive className="h-3.5 w-3.5 text-indigo-500" />
            Dữ liệu đang lưu trên thiết bị này:
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-black text-base text-indigo-600 dark:text-indigo-400">
                {stats.exams}
              </div>
              <div className="text-[11px] text-slate-500">Đề thi</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-black text-base text-emerald-600 dark:text-emerald-400">
                {stats.attempts}
              </div>
              <div className="text-[11px] text-slate-500">Lượt thi</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-black text-base text-rose-600 dark:text-rose-400">
                {stats.mistakes}
              </div>
              <div className="text-[11px] text-slate-500">Câu lỗi sai</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-black text-base text-violet-600 dark:text-violet-400">
                {stats.flashcards}
              </div>
              <div className="text-[11px] text-slate-500">Thẻ SRS</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-black text-base text-sky-600 dark:text-sky-400">
                {stats.customVocab}
              </div>
              <div className="text-[11px] text-slate-500">Từ tự thêm</div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60">
              <div className="font-black text-base text-amber-600 dark:text-amber-400">
                {stats.customLessons}
              </div>
              <div className="text-[11px] text-slate-500">Bài AI tạo</div>
            </div>
          </div>
        </div>

        {/* Safe Text-Only Rule Explanation */}
        <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/25 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2">
          <FileJson className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
          <span>
            <b>Cơ chế chống tràn RAM an toàn:</b> Bản sao lưu JSON chỉ chứa dữ liệu văn bản (tiến độ 90 ngày, điểm số, đề thi, cache lời giải AI, sổ lỗi sai &amp; Flashcard — nặng vài trăm KB). Các file MP3/Ảnh nặng giữ nguyên tại máy; nếu chuyển máy mới chỉ cần bấm <b>&ldquo;Gắn lại MP3&rdquo;</b> ngay trên thẻ đề đó.
          </span>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-3 text-xs font-bold text-white shadow-sm disabled:opacity-50 transition-colors"
          >
            <Download className="h-4 w-4" />
            Sao lưu (Export JSON)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-3 text-xs font-bold text-slate-800 dark:text-slate-100 disabled:opacity-50 transition-colors"
          >
            <Upload className="h-4 w-4 text-emerald-500" />
            Khôi phục (Import JSON)
          </button>
        </div>

        {statusMsg && (
          <div
            className={`flex items-start gap-2 rounded-xl p-3 text-xs leading-relaxed ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            {statusMsg.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};
