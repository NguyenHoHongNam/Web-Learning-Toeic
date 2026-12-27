import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  Download,
  FileJson,
  HardDrive,
  Loader2,
  Upload,
  Wifi,
  X,
} from 'lucide-react';
import type { TextOnlyBackupPayload, UserSettings } from '../types/toeic';
import { exportTextBackup, importTextBackup } from '../db/storage';
import {
  getLastCloudSyncAt,
  pullBackupFromSupabase,
  pushBackupToSupabase,
  SUPABASE_SETUP_SQL,
  testSupabaseSyncConnection,
} from '../services/supabaseSyncService';

interface BackupModalProps {
  stats: {
    exams: number;
    attempts: number;
    mistakes: number;
    flashcards: number;
    customVocab: number;
    customLessons: number;
  };
  settings: UserSettings;
  onUpdateSupabaseSettings: (cfg: {
    supabaseUrl: string;
    supabaseAnonKey: string;
    supabaseSyncCode: string;
    supabaseAutoSync: boolean;
  }) => void;
  onImported: () => Promise<void>;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  stats,
  settings,
  onUpdateSupabaseSettings,
  onImported,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'cloud' | 'json'>('cloud');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Supabase cloud sync form state
  const [sbUrl, setSbUrl] = useState(settings.supabaseUrl || '');
  const [sbKey, setSbKey] = useState(settings.supabaseAnonKey || '');
  const [sbCode, setSbCode] = useState(settings.supabaseSyncCode || '');
  const [sbAuto, setSbAuto] = useState(Boolean(settings.supabaseAutoSync));
  const [copiedSql, setCopiedSql] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(() => getLastCloudSyncAt());

  const saveSyncForm = () => {
    onUpdateSupabaseSettings({
      supabaseUrl: sbUrl.trim(),
      supabaseAnonKey: sbKey.trim(),
      supabaseSyncCode: sbCode.trim(),
      supabaseAutoSync: sbAuto,
    });
  };

  const handleTestSupabase = async () => {
    saveSyncForm();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await testSupabaseSyncConnection({
        supabaseUrl: sbUrl,
        supabaseAnonKey: sbKey,
        supabaseSyncCode: sbCode,
      });
      setStatusMsg({ type: res.ok ? 'ok' : 'err', text: res.message });
    } finally {
      setBusy(false);
    }
  };

  const handlePushCloud = async () => {
    saveSyncForm();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await pushBackupToSupabase({
        supabaseUrl: sbUrl,
        supabaseAnonKey: sbKey,
        supabaseSyncCode: sbCode,
      });
      setLastSyncAt(res.updatedAt);
      setStatusMsg({
        type: 'ok',
        text: `Đã đẩy tiến độ lên Supabase thành công (${res.sizeKb} KB — lúc ${new Date(
          res.updatedAt
        ).toLocaleTimeString('vi-VN')})! Mở điện thoại nhập cùng Mã đồng bộ rồi bấm "Tải từ Cloud" để nhận ngay.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lỗi đẩy dữ liệu lên Supabase.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePullCloud = async () => {
    saveSyncForm();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await pullBackupFromSupabase({
        supabaseUrl: sbUrl,
        supabaseAnonKey: sbKey,
        supabaseSyncCode: sbCode,
      });
      setLastSyncAt(res.updatedAt);
      await onImported();
      setStatusMsg({
        type: 'ok',
        text: `Đã tải & hợp nhất thành công ${res.payload.exams.length} đề, ${res.payload.attempts.length} lượt thi, ${res.payload.mistakes.length} lỗi sai và ${res.payload.flashcards.length} Flashcard SRS từ Supabase!`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lỗi tải dữ liệu từ Supabase.',
      });
    } finally {
      setBusy(false);
    }
  };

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
        text: `Đã xuất file sao lưu an toàn (${sizeKb} KB — chỉ dữ liệu văn bản, không kèm file MP3/PDF nặng để chống tràn RAM).`,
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
        (e) => e.audioBlobId || e.pdfBlobId || e.groups.some((g) => g.imageBlobId)
      ).length;

      setStatusMsg({
        type: 'ok',
        text: `Khôi phục thành công ${payload.exams.length} đề thi, ${payload.attempts.length} lịch sử bài làm, ${payload.mistakes.length} câu lỗi sai, ${payload.flashcards.length} Flashcard SRS!${
          examsWithMedia > 0
            ? ` Lưu ý: Có ${examsWithMedia} đề có gắn file MP3/PDF cục bộ — trên thiết bị mới hãy bấm "Gắn lại MP3/PDF" ngay trên thẻ đề đó.`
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto ios-scroll rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-5 safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Đồng bộ Cloud (Supabase) &amp; Sao lưu JSON
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đồng bộ tiến độ 90 ngày, Flashcard SRS &amp; Lỗi sai giữa PC và Điện thoại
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

        {/* Sub-tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('cloud');
              setStatusMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
              activeTab === 'cloud'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Cloud className="h-4 w-4" />
            Đồng bộ Cloud (Supabase)
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('json');
              setStatusMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
              activeTab === 'json'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <FileJson className="h-4 w-4" />
            Xuất / Nhập file JSON Offline
          </button>
        </div>

        {/* Current Local IndexedDB Summary */}
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-indigo-500" />
              Dữ liệu trên thiết bị này:
            </span>
            {lastSyncAt && (
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Đồng bộ gần nhất: {new Date(lastSyncAt).toLocaleString('vi-VN')}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
            {[
              { label: 'Đề thi', val: stats.exams, cls: 'text-indigo-600 dark:text-indigo-400' },
              { label: 'Lượt thi', val: stats.attempts, cls: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Lỗi sai', val: stats.mistakes, cls: 'text-rose-600 dark:text-rose-400' },
              { label: 'Thẻ SRS', val: stats.flashcards, cls: 'text-violet-600 dark:text-violet-400' },
              { label: 'Từ thêm', val: stats.customVocab, cls: 'text-sky-600 dark:text-sky-400' },
              { label: 'Bài AI', val: stats.customLessons, cls: 'text-amber-600 dark:text-amber-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200/70 dark:border-slate-700/60"
              >
                <div className={`font-black text-sm ${item.cls}`}>{item.val}</div>
                <div className="text-[10px] text-slate-500">{item.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* TAB 1: SUPABASE CLOUD SYNC */}
        {activeTab === 'cloud' && (
          <div className="space-y-3.5">
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  1. Supabase Project URL (tạo project miễn phí tại supabase.com)
                </label>
                <input
                  type="url"
                  value={sbUrl}
                  onChange={(e) => setSbUrl(e.target.value)}
                  placeholder="https://xxxxxxxxxxxx.supabase.co"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  2. Supabase Publishable / Anon Key
                </label>
                <input
                  type="password"
                  value={sbKey}
                  onChange={(e) => setSbKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIs... hoặc sb_publishable_..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  3. Mã đồng bộ cá nhân (tự đặt ≥6 ký tự — nhập giống nhau trên PC &amp; Điện thoại)
                </label>
                <input
                  type="text"
                  value={sbCode}
                  onChange={(e) => setSbCode(e.target.value)}
                  placeholder="VD: nam-toeic-800-secret"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={sbAuto}
                  onChange={(e) => {
                    setSbAuto(e.target.checked);
                    onUpdateSupabaseSettings({
                      supabaseUrl: sbUrl.trim(),
                      supabaseAnonKey: sbKey.trim(),
                      supabaseSyncCode: sbCode.trim(),
                      supabaseAutoSync: e.target.checked,
                    });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Tự động đẩy lên Cloud mỗi khi nộp bài, lưu thẻ SRS hoặc chốt ngày 90 ngày
              </label>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTestSupabase()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-100 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5 text-indigo-500" />}
                Kiểm tra
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePushCloud()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Đẩy lên Cloud
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handlePullCloud()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
              >
                <CloudDownload className="h-3.5 w-3.5" />
                Tải từ Cloud
              </button>
            </div>

            {/* Collapsible 1-click SQL setup snippet */}
            <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 text-xs">
              <summary className="cursor-pointer font-bold text-indigo-600 dark:text-indigo-400">
                Hướng dẫn tạo bảng Supabase trong 10 giây (bấm để mở SQL)
              </summary>
              <div className="mt-2.5 space-y-2">
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Mở dự án trên <b>supabase.com → SQL Editor → New Query</b>, dán đoạn SQL dưới đây rồi bấm <b>Run</b> 1 lần duy nhất:
                </p>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">
                  {SUPABASE_SETUP_SQL}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(SUPABASE_SETUP_SQL);
                    setCopiedSql(true);
                    setTimeout(() => setCopiedSql(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                >
                  {copiedSql ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedSql ? 'Đã copy SQL!' : 'Copy SQL thiết lập'}
                </button>
              </div>
            </details>
          </div>
        )}

        {/* TAB 2: TEXT-ONLY JSON BACKUP & RESTORE */}
        {activeTab === 'json' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/25 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2">
              <FileJson className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
              <span>
                <b>Cơ chế chống tràn RAM an toàn:</b> Bản sao lưu JSON chỉ chứa dữ liệu văn bản (tiến độ 90 ngày, điểm số, đề thi, cache lời giải AI, sổ lỗi sai &amp; Flashcard — nặng vài trăm KB). Các file MP3/PDF nặng giữ nguyên tại máy; sang máy mới chỉ cần bấm <b>&ldquo;Gắn lại MP3/PDF&rdquo;</b>.
              </span>
            </div>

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
          </div>
        )}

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
