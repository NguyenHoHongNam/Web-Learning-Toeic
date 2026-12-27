import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPaste,
  FileAudio,
  FileText,
  Globe,
  ImagePlus,
  KeyRound,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ExamSet, ToeicPart } from '../types/toeic';
import {
  extractExamFromFiles,
  extractExamFromText,
  generateExamBatch,
  getPdfPageCount,
  scrapeExamFromUrl,
} from '../services/geminiService';
import {
  buildAnswerSheetExamSet,
  getPresetRange,
  parseRawAnswerKey,
  type AnswerSheetPreset,
} from '../utils/answerKeyParser';
import { saveMediaBlob } from '../db/storage';
import { ExamPreviewEditor } from './ExamPreviewEditor';

interface ExamImportStudioProps {
  apiKey: string;
  initialMode?: StudioMode;
  onOpenApiKeyModal: () => void;
  onSaveExam: (exam: ExamSet, startImmediately: boolean) => Promise<void>;
  onClose: () => void;
}

export type StudioMode = 'answer_sheet' | 'file' | 'text' | 'ai' | 'url';

const TOPIC_PRESETS = [
  'Business & Office Operations',
  'Finance, Accounting & Billing',
  'Human Resources & Recruitment',
  'Travel, Hotels & Conferences',
  'Logistics, Shipping & Supply Chain',
  'Marketing, Sales & Retail',
  'Real Estate, Leasing & Maintenance',
];

export const ExamImportStudio: React.FC<ExamImportStudioProps> = ({
  apiKey,
  initialMode = 'answer_sheet',
  onOpenApiKeyModal,
  onSaveExam,
  onClose,
}) => {
  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftExam, setDraftExam] = useState<ExamSet | null>(null);

  // Mode 0: Zero-Token PDF + MP3 Answer Sheet (ETS / YBM / TNT)
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetPreset, setSheetPreset] = useState<AnswerSheetPreset>('full_200');
  const [sheetCustomPart, setSheetCustomPart] = useState<ToeicPart>(5);
  const [sheetCustomStart, setSheetCustomStart] = useState(1);
  const [sheetCustomEnd, setSheetCustomEnd] = useState(30);
  const [sheetPdfFile, setSheetPdfFile] = useState<File | null>(null);
  const [sheetAudioFile, setSheetAudioFile] = useState<File | null>(null);
  const [sheetRawKey, setSheetRawKey] = useState('');
  const sheetPdfInputRef = useRef<HTMLInputElement>(null);
  const sheetAudioInputRef = useRef<HTMLInputElement>(null);

  // Mode 1: Files (PDF + Multiple Images + Optional Local Audio)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<Record<string, string>>({});
  const [pdfPageCount, setPdfPageCount] = useState<number | null>(null);
  const [pdfFrom, setPdfFrom] = useState(1);
  const [pdfTo, setPdfTo] = useState(4);
  const [localAudioFile, setLocalAudioFile] = useState<File | null>(null);
  const [fileTitleHint, setFileTitleHint] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Mode 2: Raw Text
  const [rawText, setRawText] = useState('');
  const [textTitleHint, setTextTitleHint] = useState('');

  // Mode 3: AI Generate
  const [aiPart, setAiPart] = useState<Exclude<ToeicPart, 1>>(5);
  const [aiLevel, setAiLevel] = useState<'600' | '700' | '800+'>('800+');
  const [aiTopic, setAiTopic] = useState(TOPIC_PRESETS[0]);
  const [aiCount, setAiCount] = useState(15);

  // Mode 4: URL Scrape
  const [targetUrl, setTargetUrl] = useState('');

  // Support Ctrl+V / Cmd+V pasting screenshots directly in Mode 1!
  useEffect(() => {
    if (mode !== 'file' || draftExam) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedImages: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            const named = new File(
              [blob],
              `screenshot-${Date.now()}-${i + 1}.png`,
              { type: blob.type || 'image/png' }
            );
            pastedImages.push(named);
          }
        }
      }
      if (pastedImages.length > 0) {
        e.preventDefault();
        void appendFiles(pastedImages);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [mode, draftExam]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(filePreviews).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [filePreviews]);

  const appendFiles = async (incoming: File[]) => {
    setErrorMsg(null);
    const valid = incoming.filter(
      (f) =>
        f.type.startsWith('image/') ||
        f.type === 'application/pdf' ||
        f.name.toLowerCase().endsWith('.pdf')
    );
    if (valid.length === 0) return;

    const newPreviews: Record<string, string> = {};
    for (const f of valid) {
      if (f.type.startsWith('image/')) {
        newPreviews[`${f.name}_${f.size}`] = URL.createObjectURL(f);
      } else if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        try {
          const pages = await getPdfPageCount(f);
          setPdfPageCount(pages);
          setPdfFrom(1);
          setPdfTo(Math.min(pages, 4));
        } catch {
          setPdfPageCount(null);
        }
      }
    }

    setFilePreviews((prev) => ({ ...prev, ...newPreviews }));
    setSelectedFiles((prev) => [...prev, ...valid]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (!next.some((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))) {
        setPdfPageCount(null);
      }
      return next;
    });
  };

  const requireApiKeyOrWarn = (): boolean => {
    if (!apiKey.trim()) {
      setErrorMsg(
        'Bạn cần nhập Google Gemini API Key trước khi chạy tính năng AI. Hãy bấm nút "Cài đặt API Key" ngay bên dưới.'
      );
      return false;
    }
    return true;
  };

  const handleRunFileExtraction = async () => {
    if (!requireApiKeyOrWarn()) return;
    if (selectedFiles.length === 0) {
      setErrorMsg('Hãy chọn hoặc dán (Ctrl+V) ít nhất 1 file ảnh/PDF đề thi.');
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    setProgressMsg('Đang chuẩn bị dữ liệu tệp...');

    try {
      let audioBlobId: string | undefined;
      if (localAudioFile) {
        setProgressMsg(`Đang lưu file audio "${localAudioFile.name}" vào IndexedDB...`);
        audioBlobId = `audio_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveMediaBlob({
          id: audioBlobId,
          blob: localAudioFile,
          mimeType: localAudioFile.type || 'audio/mpeg',
          name: localAudioFile.name,
          createdAt: Date.now(),
        });
      }

      const exam = await extractExamFromFiles(apiKey, {
        files: selectedFiles,
        pdfPageFrom: pdfPageCount ? pdfFrom : undefined,
        pdfPageTo: pdfPageCount ? pdfTo : undefined,
        titleHint: fileTitleHint,
        audioBlobId,
        onProgress: setProgressMsg,
      });

      setDraftExam(exam);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra khi trích xuất tệp.');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  const handleRunTextExtraction = async () => {
    if (!requireApiKeyOrWarn()) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const exam = await extractExamFromText(apiKey, {
        rawText,
        titleHint: textTitleHint,
        onProgress: setProgressMsg,
      });
      setDraftExam(exam);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi chuẩn hóa văn bản.');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  const handleRunAiGenerate = async () => {
    if (!requireApiKeyOrWarn()) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const exam = await generateExamBatch(apiKey, {
        part: aiPart,
        level: aiLevel,
        topic: aiTopic,
        count: aiCount,
        onProgress: setProgressMsg,
      });
      setDraftExam(exam);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi sinh đề bằng AI.');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  const handleCreateAnswerSheet = async (startImmediately: boolean) => {
    setErrorMsg(null);
    setIsProcessing(true);
    setProgressMsg('Đang tạo phiếu trả lời chuẩn ETS (0 Token AI)...');

    try {
      let pdfBlobId: string | undefined;
      let audioBlobId: string | undefined;

      if (sheetPdfFile) {
        setProgressMsg(`Đang lưu file PDF "${sheetPdfFile.name}" cục bộ vào IndexedDB...`);
        pdfBlobId = `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveMediaBlob({
          id: pdfBlobId,
          blob: sheetPdfFile,
          mimeType: sheetPdfFile.type || 'application/pdf',
          name: sheetPdfFile.name,
          createdAt: Date.now(),
        });
      }

      if (sheetAudioFile) {
        setProgressMsg(`Đang lưu file MP3 "${sheetAudioFile.name}" cục bộ vào IndexedDB...`);
        audioBlobId = `audio_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveMediaBlob({
          id: audioBlobId,
          blob: sheetAudioFile,
          mimeType: sheetAudioFile.type || 'audio/mpeg',
          name: sheetAudioFile.name,
          createdAt: Date.now(),
        });
      }

      const range = getPresetRange(sheetPreset, sheetCustomStart, sheetCustomEnd);
      const parsed = parseRawAnswerKey(sheetRawKey, range.start);
      const autoTitle =
        sheetTitle.trim() ||
        (sheetPdfFile
          ? sheetPdfFile.name.replace(/\.pdf$/i, '')
          : `ETS/YBM Answer Sheet (${range.start}–${range.end})`);

      const exam = buildAnswerSheetExamSet({
        title: autoTitle,
        preset: sheetPreset,
        customPart: sheetCustomPart,
        customStart: sheetCustomStart,
        customEnd: sheetCustomEnd,
        parsedKey: parsed.answers,
        pdfBlobId,
        audioBlobId,
        pdfFileName: sheetPdfFile?.name,
        audioFileName: sheetAudioFile?.name,
      });

      await onSaveExam(exam, startImmediately);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi tạo phiếu trả lời.');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  const handleRunUrlScrape = async () => {
    if (!requireApiKeyOrWarn()) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const exam = await scrapeExamFromUrl(apiKey, {
        url: targetUrl,
        onProgress: setProgressMsg,
      });
      setDraftExam(exam);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi cào đề từ URL.');
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  // If extraction/generation succeeded, show mandatory Preview & Quick Edit screen!
  if (draftExam) {
    return (
      <ExamPreviewEditor
        draftExam={draftExam}
        onCancel={() => setDraftExam(null)}
        onSaveOnly={async (finalExam) => {
          await onSaveExam(finalExam, false);
          onClose();
        }}
        onSaveAndStart={async (finalExam) => {
          await onSaveExam(finalExam, true);
          onClose();
        }}
      />
    );
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 2 Studio • Gemini 2.5 Flash Multimodal
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            Tạo đề AI &amp; Bóc tách đề ETS đa nguồn
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" /> Quay lại Ngân hàng đề
        </button>
      </div>

      {/* API Key Warning if missing (not required for 0-Token Answer Sheet mode!) */}
      {!apiKey.trim() && mode !== 'answer_sheet' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-950 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Chưa có <b>Gemini API Key</b>. Hãy nhập Key từ Google AI Studio để kích hoạt bóc tách PDF/Ảnh, cào URL và AI sinh đề (hoặc dùng <b>Chế độ Phiếu trả lời PDF + MP3</b> hoàn toàn <b>0 Token AI</b>!).
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            Nhập API Key ngay
          </button>
        </div>
      )}

      {/* 5 Modes Tab Bar (0-Token PDF+MP3 Answer Sheet FIRST!) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
        {(
          [
            {
              id: 'answer_sheet',
              title: '0. Phiếu trả lời PDF+MP3',
              sub: '0 Token AI • ETS/YBM/TNT',
              icon: <ClipboardCheck className="h-4 w-4 text-emerald-500" />,
            },
            {
              id: 'file',
              title: '1. AI Đọc Ảnh / PDF',
              sub: 'Ctrl+V ảnh / cắt trang PDF',
              icon: <ImagePlus className="h-4 w-4" />,
            },
            {
              id: 'text',
              title: '2. Dán văn bản thô',
              sub: 'Tự động chia đoạn & chuẩn hóa',
              icon: <FileText className="h-4 w-4" />,
            },
            {
              id: 'ai',
              title: '3. AI Sinh đề mới',
              sub: 'Batch tối đa 20 câu / lượt',
              icon: <Sparkles className="h-4 w-4" />,
            },
            {
              id: 'url',
              title: '4. Cào đề từ Link URL',
              sub: 'Trang text công khai (r.jina.ai)',
              icon: <Globe className="h-4 w-4" />,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={isProcessing}
            onClick={() => {
              setMode(tab.id);
              setErrorMsg(null);
            }}
            className={`text-left rounded-2xl border p-3.5 transition-all ${
              mode === tab.id
                ? tab.id === 'answer_sheet'
                  ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20'
                  : 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 ring-2 ring-indigo-500/20'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div
              className={`flex items-center gap-2 text-xs font-bold ${
                mode === tab.id
                  ? tab.id === 'answer_sheet'
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.title}</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {tab.sub}
            </div>
          </button>
        ))}
      </div>

      {/* Step-by-step Progress Banner */}
      {isProcessing && (
        <div className="flex items-center gap-3 rounded-2xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 p-4 text-sm font-semibold text-indigo-800 dark:text-indigo-200">
          <Loader2 className="h-5 w-5 animate-spin shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>{progressMsg || 'AI đang xử lý...'}</span>
        </div>
      )}

      {/* Friendly Error Banner */}
      {errorMsg && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
          {!apiKey.trim() && (
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              Mở cài đặt Key
            </button>
          )}
        </div>
      )}

      {/* ==================== MODE 0: ZERO-TOKEN PDF + MP3 ANSWER SHEET (ETS / YBM / TNT) ==================== */}
      {mode === 'answer_sheet' && (() => {
        const range = getPresetRange(sheetPreset, sheetCustomStart, sheetCustomEnd);
        const parsedPreview = parseRawAnswerKey(sheetRawKey, range.start);
        const totalExpected = range.end - range.start + 1;

        return (
          <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 p-4 text-xs text-emerald-950 dark:text-emerald-200 leading-relaxed">
              <b>Tiết kiệm 100% Token AI (0 request Gemini):</b> Mở trực tiếp file <b>PDF</b> + băng <b>MP3</b> từ bộ <b>ETS 2023 / YBM 2025 / TNT TOEIC</b> trong máy, tô đáp án trên phiếu 200 câu chuẩn phòng thi và dán bảng đáp án cuối sách để chấm tự động + quy đổi điểm ETS 10–990!
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tên bộ đề
                </label>
                <input
                  type="text"
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  placeholder="VD: ETS 2023 Test 1 (Full 200 câu)"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Cấu trúc phiếu trả lời
                </label>
                <select
                  value={sheetPreset}
                  onChange={(e) => setSheetPreset(e.target.value as AnswerSheetPreset)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="full_200">Full Test chuẩn ETS (Câu 1–200 • 120 phút)</option>
                  <option value="listening_100">Chỉ Listening (Câu 1–100 • 45 phút)</option>
                  <option value="reading_100">Chỉ Reading (Câu 101–200 • 75 phút)</option>
                  <option value="mini_100">Mini Test (Câu 1–100 đủ Part 1–7 • 60 phút)</option>
                  <option value="custom_part">Tùy chỉnh khoảng câu / 1 Part lẻ (TNT, 1560 câu...)</option>
                </select>
              </div>
            </div>

            {sheetPreset === 'custom_part' && (
              <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Thuộc Part</label>
                  <select
                    value={sheetCustomPart}
                    onChange={(e) => setSheetCustomPart(Number(e.target.value) as ToeicPart)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                      <option key={p} value={p}>
                        Part {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Từ câu số</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={sheetCustomStart}
                    onChange={(e) => setSheetCustomStart(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Đến câu số</label>
                  <input
                    type="number"
                    min={sheetCustomStart}
                    max={500}
                    value={sheetCustomEnd}
                    onChange={(e) =>
                      setSheetCustomEnd(Math.max(sheetCustomStart, Number(e.target.value) || sheetCustomStart))
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                  />
                </div>
              </div>
            )}

            {/* Local PDF & MP3 Pickers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
                <input
                  ref={sheetPdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSheetPdfFile(f);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <FileText className="h-4 w-4 text-rose-500" />
                    File đề thi PDF (tùy chọn)
                  </div>
                  <button
                    type="button"
                    onClick={() => sheetPdfInputRef.current?.click()}
                    className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold hover:bg-slate-100"
                  >
                    {sheetPdfFile ? 'Đổi PDF' : 'Chọn PDF'}
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {sheetPdfFile
                    ? `✓ ${sheetPdfFile.name} (${(sheetPdfFile.size / (1024 * 1024)).toFixed(1)} MB)`
                    : 'Mở đọc trực tiếp trong app (hoặc bỏ trống nếu xem sách giấy).'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2">
                <input
                  ref={sheetAudioInputRef}
                  type="file"
                  accept="audio/mpeg,audio/wav,.mp3,.wav"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSheetAudioFile(f);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <FileAudio className="h-4 w-4 text-sky-500" />
                    File băng nghe MP3 (tùy chọn)
                  </div>
                  <button
                    type="button"
                    onClick={() => sheetAudioInputRef.current?.click()}
                    className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold hover:bg-slate-100"
                  >
                    {sheetAudioFile ? 'Đổi MP3' : 'Chọn MP3'}
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {sheetAudioFile
                    ? `✓ ${sheetAudioFile.name} (${(sheetAudioFile.size / (1024 * 1024)).toFixed(1)} MB)`
                    : 'Hỗ trợ cả Chế độ nghe thi thật khóa tua & A–B Loop.'}
                </div>
              </div>
            </div>

            {/* Raw Answer Key Box */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Dán bảng đáp án cuối sách (có thể để trống rồi dán sau khi làm xong!)
                </label>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Nhận diện: {parsedPreview.count} / {totalExpected} câu
                </span>
              </div>
              <textarea
                rows={4}
                value={sheetRawKey}
                onChange={(e) => setSheetRawKey(e.target.value)}
                placeholder={`Chấp nhận mọi kiểu copy từ sách ETS / YBM / TNT:\n• 1A 2C 3B 4D 5A 6B ...\n• 1. A   2. C   3. B   4. D\n• Hoặc dán nguyên chuỗi chữ: A C B D A B C ...`}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleCreateAnswerSheet(false)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 disabled:opacity-50"
              >
                Lưu vào Ngân hàng đề
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleCreateAnswerSheet(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-current" />
                Tạo &amp; Mở Phiếu trả lời ngay (0 Token)
              </button>
            </div>
          </div>
        );
      })()}

      {/* ==================== MODE 1: IMAGES (Ctrl+V) / PDF + LOCAL AUDIO ==================== */}
      {mode === 'file' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Tên đề gợi ý (không bắt buộc)
            </label>
            <input
              type="text"
              value={fileTitleHint}
              onChange={(e) => setFileTitleHint(e.target.value)}
              placeholder="VD: ETS 2024 Test 1 — Part 5 & 6"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Dropzone + Ctrl+V */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void appendFiles(Array.from(e.dataTransfer.files));
            }}
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 p-8 text-center hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void appendFiles(Array.from(e.target.files));
                e.target.value = '';
              }}
            />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Upload className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              Kéo-thả file PDF / Ảnh (PNG, JPG, WEBP) hoặc bấm chọn file
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <ClipboardPaste className="inline h-3.5 w-3.5 mr-1 text-indigo-500" />
              Hỗ trợ bấm <b>Ctrl+V / Cmd+V</b> dán liên tiếp nhiều ảnh chụp màn hình cho bài Part 7 dài!
            </p>
          </div>

          {/* Selected Files List */}
          {selectedFiles.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Tệp đã chọn ({selectedFiles.length}):
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {selectedFiles.map((file, idx) => {
                  const previewUrl = filePreviews[`${file.name}_${file.size}`];
                  return (
                    <div
                      key={`${file.name}_${idx}`}
                      className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2"
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={file.name}
                          className="h-24 w-full rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-24 items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 font-bold text-xs">
                          PDF ({pdfPageCount ?? '?'} trang)
                        </div>
                      )}
                      <div className="mt-1.5 truncate text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {file.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PDF Page Range Slicer (pdf-lib) */}
          {pdfPageCount !== null && (
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-4 space-y-2">
              <div className="text-xs font-bold text-indigo-800 dark:text-indigo-200">
                Cắt khoảng trang PDF bằng <code>pdf-lib</code> (Tổng {pdfPageCount} trang — tự chia 4 trang/đợt chống cắt cụt JSON)
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  Từ trang:
                  <input
                    type="number"
                    min={1}
                    max={pdfPageCount}
                    value={pdfFrom}
                    onChange={(e) =>
                      setPdfFrom(Math.max(1, Math.min(pdfPageCount, Number(e.target.value) || 1)))
                    }
                    className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-center font-bold"
                  />
                </label>
                <label className="flex items-center gap-1.5">
                  Đến trang:
                  <input
                    type="number"
                    min={pdfFrom}
                    max={pdfPageCount}
                    value={pdfTo}
                    onChange={(e) =>
                      setPdfTo(
                        Math.max(pdfFrom, Math.min(pdfPageCount, Number(e.target.value) || pdfFrom))
                      )
                    }
                    className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-center font-bold"
                  />
                </label>
                <span className="text-slate-500 dark:text-slate-400">
                  ({pdfTo - pdfFrom + 1} trang • {Math.ceil((pdfTo - pdfFrom + 1) / 4)} đợt gọi AI)
                </span>
              </div>
            </div>
          )}

          {/* Optional Local Audio (.mp3 / .wav) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5">
            <div className="flex items-center gap-2.5">
              <FileAudio className="h-5 w-5 text-sky-500" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Đính kèm Audio cục bộ (.mp3 / .wav) — Tùy chọn cho đề Listening ETS
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {localAudioFile
                    ? `Đã chọn: ${localAudioFile.name} (${(localAudioFile.size / 1024 / 1024).toFixed(1)} MB) — lưu trong IndexedDB`
                    : 'Lưu dạng Blob riêng trong IndexedDB, không làm nặng bản sao lưu JSON.'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/wav,.mp3,.wav"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setLocalAudioFile(f);
                  e.target.value = '';
                }}
              />
              {localAudioFile && (
                <button
                  type="button"
                  onClick={() => setLocalAudioFile(null)}
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Gỡ file
                </button>
              )}
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
              >
                Chọn Audio
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing || selectedFiles.length === 0}
              onClick={() => void handleRunFileExtraction()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              Bóc tách đề bằng Gemini 2.5 Flash
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODE 2: RAW TEXT ==================== */}
      {mode === 'text' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Tên bộ đề (tùy chọn)
            </label>
            <input
              type="text"
              value={textTitleHint}
              onChange={(e) => setTextTitleHint(e.target.value)}
              placeholder="VD: Part 5 Grammar Drill từ Study4"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Dán văn bản đề thi thô (tự động chia đợt nếu dài hơn 6.000 ký tự)
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {rawText.length.toLocaleString()} ký tự
              </span>
            </div>
            <textarea
              rows={10}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Dán đoạn văn, câu hỏi và các đáp án A/B/C/D copy từ web hoặc file Word vào đây..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3.5 font-mono text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing || rawText.trim().length < 30}
              onClick={() => void handleRunTextExtraction()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              Chuẩn hóa thành bài thi tương tác
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODE 3: AI GENERATE NEW EXAM ==================== */}
      {mode === 'ai' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Chọn Part cần sinh đề
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([2, 3, 4, 5, 6, 7] as Exclude<ToeicPart, 1>[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAiPart(p)}
                    className={`rounded-xl border py-2 text-xs font-bold transition-all ${
                      aiPart === p
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Part {p}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                *Lưu ý: Part 1 (Tranh) ưu tiên dùng Chế độ 1 Upload ảnh/PDF đề thật hoặc dữ liệu mẫu.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Mục tiêu điểm số
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['600', '700', '800+'] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setAiLevel(lv)}
                    className={`rounded-xl border py-2 text-xs font-bold transition-all ${
                      aiLevel === lv
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    Target {lv}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    Số lượng câu hỏi (tối đa 20 câu/đợt)
                  </span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {aiCount} câu
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={20}
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Chủ đề kinh doanh TOEIC
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {TOPIC_PRESETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAiTopic(t)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    aiTopic === t
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Hoặc nhập chủ đề bất kỳ..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleRunAiGenerate()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              Sinh {aiCount} câu Part {aiPart} (Target {aiLevel})
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODE 4: SCRAPE PUBLIC URL ==================== */}
      {mode === 'url' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <b>Lưu ý thực tế:</b> Chế độ cào qua <code>r.jina.ai</code> hoạt động tốt nhất với các trang/blog chia sẻ đề <b>công khai dạng text (Part 5/6/7)</b>. Với web yêu cầu đăng nhập hoặc chặn Cloudflare (như Study4), hãy copy văn bản dán sang <b>Chế độ 2</b> hoặc chụp màn hình bấm <code>Ctrl+V</code> ở <b>Chế độ 1</b>.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Đường dẫn URL trang chứa đề TOEIC
            </label>
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://example.com/toeic-part-5-practice-test"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={isProcessing || !targetUrl.trim()}
              onClick={() => void handleRunUrlScrape()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Globe className="h-4 w-4" />
              Cào đề &amp; Bóc tách bằng AI
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
