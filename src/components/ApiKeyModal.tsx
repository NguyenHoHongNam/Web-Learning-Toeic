import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Leaf,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import {
  GEMINI_MODEL_CANDIDATES,
  getActiveGeminiModel,
  setActiveGeminiModel,
  testGeminiConnection,
} from '../services/geminiService';
import {
  AI_FEATURE_LABELS,
  getTodayAiUsage,
  resetTodayAiUsage,
  type AiFeatureCategory,
  type DailyAiUsageStats,
} from '../utils/aiQuotaTracker';

interface ApiKeyModalProps {
  currentKey: string;
  aiEconomyMode: boolean;
  dailyAiLimit: number;
  onSave: (newKey: string) => void;
  onUpdateQuotaConfig: (cfg: { aiEconomyMode: boolean; dailyAiLimit: number }) => void;
  onClose: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  currentKey,
  aiEconomyMode,
  dailyAiLimit,
  onSave,
  onUpdateQuotaConfig,
  onClose,
}) => {
  const [value, setValue] = useState(currentKey);
  const [selectedModel, setSelectedModel] = useState<string>(() => getActiveGeminiModel());
  const [economy, setEconomy] = useState(aiEconomyMode);
  const [limit, setLimit] = useState(dailyAiLimit);
  const [usage, setUsage] = useState<DailyAiUsageStats>(() => getTodayAiUsage());
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const sync = () => setUsage(getTodayAiUsage());
    window.addEventListener('toeic-ai-quota-updated', sync);
    return () => window.removeEventListener('toeic-ai-quota-updated', sync);
  }, []);

  const handleTest = async () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setTestResult({
        ok: false,
        message: 'Hãy nhập Gemini API Key trước khi kiểm tra kết nối.',
      });
      return;
    }
    setTesting(true);
    setTestResult(null);
    setActiveGeminiModel(selectedModel);
    try {
      const res = await testGeminiConnection(trimmed);
      if (res.usedModel) {
        setSelectedModel(res.usedModel);
      }
      setTestResult({ ok: res.ok, message: res.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveGeminiModel(selectedModel);
    onUpdateQuotaConfig({ aiEconomyMode: economy, dailyAiLimit: Math.max(5, limit) });
    onSave(value.trim());
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 550);
  };

  const quotaPct = Math.min(100, Math.round((usage.calls / Math.max(1, limit)) * 100));
  const isNearQuota = quotaPct >= 80;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto ios-scroll rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl safe-pb">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Cài đặt Google Gemini API Key
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                SDK chính thức <code className="font-mono">@google/genai</code> • Model{' '}
                <code className="font-mono text-indigo-600 dark:text-indigo-400">
                  {selectedModel}
                </code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                API Key từ Google AI Studio (AIza... hoặc AQ....)
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Lấy Key miễn phí <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setTestResult(null);
                }}
                placeholder="Dán Gemini API Key của bạn vào đây..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2.5 pl-3.5 pr-10 font-mono text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                title={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={testing || !value.trim()}
                onClick={() => void handleTest()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 disabled:opacity-50 transition-colors"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wifi className="h-3.5 w-3.5" />
                )}
                {testing ? 'Đang kiểm tra kết nối...' : 'Kiểm tra kết nối'}
              </button>

              <select
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  setActiveGeminiModel(e.target.value);
                  setTestResult(null);
                }}
                aria-label="Chọn model Gemini"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                {Array.from(new Set([selectedModel, ...GEMINI_MODEL_CANDIDATES])).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                testResult.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          {/* Feature E: AI Quota Monitor & Economy Mode */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-200">
                <Activity className={`h-4 w-4 ${isNearQuota ? 'text-amber-500' : 'text-indigo-500'}`} />
                Lượt dùng AI hôm nay ({usage.date})
              </div>
              <button
                type="button"
                onClick={() => setUsage(resetTodayAiUsage())}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600"
                title="Đặt lại bộ đếm hôm nay"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900 dark:text-white">
                  {usage.calls} / {limit} lượt gọi API{' '}
                  <span className="font-normal text-slate-500">
                    (~{(usage.estimatedTokens / 1000).toFixed(1)}k tokens)
                  </span>
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Tiết kiệm {usage.cacheHits} lượt nhờ Cache
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className={`h-full rounded-full transition-all ${
                    quotaPct >= 100
                      ? 'bg-rose-500'
                      : quotaPct >= 80
                        ? 'bg-amber-500'
                        : 'bg-indigo-500'
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
              {isNearQuota && (
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  ⚠ Sắp chạm ngưỡng cảnh báo ngày ({quotaPct}%). Hãy chuyển sang chế độ <b>Phiếu trả lời PDF+MP3 (0 Token)</b> hoặc <b>Part 5 600 từ Offline</b>!
                </p>
              )}
            </div>

            {Object.keys(usage.byFeature).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(Object.entries(usage.byFeature) as [AiFeatureCategory, number][]).map(
                  ([feat, cnt]) => (
                    <span
                      key={feat}
                      className="rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                    >
                      {AI_FEATURE_LABELS[feat] ?? feat}: <b>{cnt}</b>
                    </span>
                  )
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={economy}
                  onChange={(e) => setEconomy(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                Chế độ Tiết kiệm Token (ưu tiên Cache &amp; rút gọn ngữ cảnh)
              </label>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span>Cảnh báo:</span>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={limit}
                  onChange={(e) => setLimit(Math.max(5, Number(e.target.value) || 40))}
                  className="w-14 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 text-center font-mono text-xs font-bold text-slate-900 dark:text-white"
                />
                <span>lượt/ngày</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <b>An toàn khi chạy Online (PC &amp; Điện thoại):</b> API Key chỉ lưu cục bộ trong <code>localStorage</code> trên từng thiết bị của bạn, không bao giờ gửi lên máy chủ trung gian hay đưa vào mã nguồn GitHub.
            </span>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Đã lưu API Key thành công!
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            {currentKey ? (
              <button
                type="button"
                onClick={() => {
                  setValue('');
                  setTestResult(null);
                  onSave('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa Key
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
              >
                Lưu cấu hình
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
