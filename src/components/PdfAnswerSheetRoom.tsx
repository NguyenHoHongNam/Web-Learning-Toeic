import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileAudio,
  FileText,
  Flag,
  KeyRound,
  Pause,
  Play,
  Send,
  Timer,
  Upload,
  X,
} from 'lucide-react';
import type {
  ActiveSession,
  AnswerOption,
  ExamAttempt,
  ExamSet,
  Question,
  QuestionGroup,
  ToeicPart,
  UserSettings,
} from '../types/toeic';
import {
  calculateExamResults,
  formatDurationClock,
  isListeningPart,
} from '../utils/etsScoring';
import { parseRawAnswerKey } from '../utils/answerKeyParser';
import { isIosDevice } from '../utils/devicePlatform';
import {
  clearActiveSession,
  getMediaBlob,
  saveActiveSession,
  saveAttempt,
  saveMediaBlob,
  upsertMistake,
} from '../db/storage';
import { LocalAudioPlayer } from './LocalAudioPlayer';

interface PdfAnswerSheetRoomProps {
  exam: ExamSet;
  initialSession: ActiveSession;
  settings: UserSettings;
  onUpdateExam: (updatedExam: ExamSet) => Promise<void>;
  onAttachAudioToExam: (exam: ExamSet, audioFile: File) => Promise<void>;
  onOpenApiKeyModal: () => void;
  onExit: () => void;
  onSubmitComplete: (
    attempt: ExamAttempt,
    activeGroups: QuestionGroup[],
    updatedExam: ExamSet
  ) => void;
}

export const PdfAnswerSheetRoom: React.FC<PdfAnswerSheetRoomProps> = ({
  exam,
  initialSession,
  settings,
  onUpdateExam,
  onAttachAudioToExam,
  onOpenApiKeyModal,
  onExit,
  onSubmitComplete,
}) => {
  const [liveExam, setLiveExam] = useState<ExamSet>(exam);
  useEffect(() => {
    setLiveExam(exam);
  }, [exam]);

  const activeGroups = useMemo(
    () => liveExam.groups.filter((g) => initialSession.selectedParts.includes(g.part)),
    [liveExam.groups, initialSession.selectedParts]
  );

  const flatRows = useMemo(() => {
    const list: { question: Question; group: QuestionGroup; flatIndex: number }[] = [];
    for (const group of activeGroups) {
      for (const question of group.questions) {
        list.push({ question, group, flatIndex: list.length });
      }
    }
    return list;
  }, [activeGroups]);

  const [answers, setAnswers] = useState<Record<string, AnswerOption>>(
    initialSession.answers
  );
  const [strikethroughs, setStrikethroughs] = useState<
    Record<string, AnswerOption[]>
  >(initialSession.strikethroughs);
  const [flaggedIds, setFlaggedIds] = useState<string[]>(initialSession.flaggedIds);
  const [remainingSeconds, setRemainingSeconds] = useState(
    initialSession.remainingSeconds
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(initialSession.elapsedSeconds);
  const [timeSpentPerQuestion, setTimeSpentPerQuestion] = useState<
    Record<string, number>
  >(initialSession.timeSpentPerQuestion);

  const [focusedIndex, setFocusedIndex] = useState(
    Math.min(initialSession.currentIndex, Math.max(0, flatRows.length - 1))
  );
  const [partFilter, setPartFilter] = useState<'all' | ToeicPart>('all');
  const [mobilePane, setMobilePane] = useState<'pdf' | 'sheet'>('sheet');
  const [isPaused, setIsPaused] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [rawKeyInput, setRawKeyInput] = useState('');
  const [keyNotice, setKeyNotice] = useState<string | null>(null);

  // PDF Blob URL resolution
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>('Tài liệu đề thi PDF');
  const pdfPickerRef = useRef<HTMLInputElement | null>(null);
  const audioPickerRef = useRef<HTMLInputElement | null>(null);

  const startedAtRef = useRef<number>(Date.now() - initialSession.elapsedSeconds * 1000);

  useEffect(() => {
    let url: string | null = null;
    let active = true;

    async function loadPdf() {
      if (!liveExam.pdfBlobId) {
        setPdfUrl(null);
        return;
      }
      const rec = await getMediaBlob(liveExam.pdfBlobId);
      if (!active) return;
      if (rec?.blob) {
        url = URL.createObjectURL(rec.blob);
        setPdfFileName(rec.name || 'Đề thi PDF');
        setPdfUrl(url);
      } else {
        setPdfUrl(null);
      }
    }

    void loadPdf();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [liveExam.pdfBlobId]);

  const handleAttachPdfFile = async (file: File) => {
    const pdfBlobId = `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await saveMediaBlob({
      id: pdfBlobId,
      blob: file,
      mimeType: file.type || 'application/pdf',
      name: file.name,
      createdAt: Date.now(),
    });
    const updated: ExamSet = { ...liveExam, pdfBlobId };
    setLiveExam(updated);
    await onUpdateExam(updated);
  };

  // Auto-save ref
  const latestRef = useRef({
    focusedIndex,
    answers,
    strikethroughs,
    flaggedIds,
    remainingSeconds,
    elapsedSeconds,
    timeSpentPerQuestion,
  });
  latestRef.current = {
    focusedIndex,
    answers,
    strikethroughs,
    flaggedIds,
    remainingSeconds,
    elapsedSeconds,
    timeSpentPerQuestion,
  };

  const persistNow = useCallback(() => {
    const s = latestRef.current;
    void saveActiveSession({
      examId: liveExam.id,
      examTitle: liveExam.title,
      selectedParts: initialSession.selectedParts,
      mode: initialSession.mode,
      strictListeningExam: initialSession.strictListeningExam,
      currentIndex: s.focusedIndex,
      answers: s.answers,
      strikethroughs: s.strikethroughs,
      highlights: [],
      flaggedIds: s.flaggedIds,
      remainingSeconds: s.remainingSeconds,
      elapsedSeconds: s.elapsedSeconds,
      timeSpentPerQuestion: s.timeSpentPerQuestion,
    });
  }, [
    liveExam.id,
    liveExam.title,
    initialSession.selectedParts,
    initialSession.mode,
    initialSession.strictListeningExam,
  ]);

  useEffect(() => {
    persistNow();
  }, [answers, strikethroughs, flaggedIds, focusedIndex, persistNow]);

  const handleFinalizeSubmit = useCallback(async () => {
    const s = latestRef.current;
    const computed = calculateExamResults(
      activeGroups,
      s.answers,
      s.timeSpentPerQuestion,
      liveExam.category
    );

    const attempt: ExamAttempt = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      examId: liveExam.id,
      examTitle: liveExam.title,
      category: liveExam.category,
      selectedParts: initialSession.selectedParts,
      mode: initialSession.mode,
      startedAt: startedAtRef.current,
      completedAt: Date.now(),
      answers: s.answers,
      timeSpentPerQuestion: s.timeSpentPerQuestion,
      flaggedIds: s.flaggedIds,
      partStats: computed.partStats,
      etsScore: computed.etsScore,
    };

    await saveAttempt(attempt);

    for (const group of activeGroups) {
      for (const q of group.questions) {
        const chosen = s.answers[q.id];
        if (chosen && chosen !== q.correctAnswer) {
          await upsertMistake({
            id: `m_${liveExam.id}_${q.id}`,
            questionId: q.id,
            examId: liveExam.id,
            part: group.part,
            questionSnapshot: q,
            groupContextSnapshot: {
              passageTitle: group.passageTitle,
              audioStartTime: group.audioStartTime,
              audioEndTime: group.audioEndTime,
            },
            userWrongAnswer: chosen,
            resolved: false,
            wrongCount: 1,
            lastWrongAt: Date.now(),
          });
        }
      }
    }

    await clearActiveSession();
    onSubmitComplete(attempt, activeGroups, liveExam);
  }, [
    activeGroups,
    liveExam,
    initialSession.selectedParts,
    initialSession.mode,
    onSubmitComplete,
  ]);

  // Countdown + focused question timer
  const focusedQuestionId = flatRows[focusedIndex]?.question.id;
  useEffect(() => {
    if (isPaused || showSubmitConfirm || showKeyModal) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (initialSession.mode === 'exam') {
            window.clearInterval(id);
            void handleFinalizeSubmit();
          }
          return 0;
        }
        return prev - 1;
      });
      if (focusedQuestionId) {
        setTimeSpentPerQuestion((prev) => ({
          ...prev,
          [focusedQuestionId]: (prev[focusedQuestionId] ?? 0) + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    isPaused,
    showSubmitConfirm,
    showKeyModal,
    focusedQuestionId,
    initialSession.mode,
    handleFinalizeSubmit,
  ]);

  useEffect(() => {
    const id = window.setInterval(persistNow, 5000);
    return () => window.clearInterval(id);
  }, [persistNow]);

  // Keyboard shortcuts for rapid bubble filling: A/B/C/D, ArrowUp/Down, F
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (isPaused || showSubmitConfirm || showKeyModal) return;
      const item = flatRows[focusedIndex];
      if (!item) return;

      const k = e.key.toUpperCase();
      if (k === 'A' || k === 'B' || k === 'C' || (k === 'D' && item.question.options.D !== undefined)) {
        e.preventDefault();
        setAnswers((prev) => ({ ...prev, [item.question.id]: k as AnswerOption }));
        if (focusedIndex < flatRows.length - 1) {
          setFocusedIndex(focusedIndex + 1);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((i) => Math.min(flatRows.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((i) => Math.max(0, i - 1));
      } else if (k === 'F') {
        e.preventDefault();
        setFlaggedIds((prev) =>
          prev.includes(item.question.id)
            ? prev.filter((id) => id !== item.question.id)
            : [...prev, item.question.id]
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusedIndex, flatRows, isPaused, showSubmitConfirm, showKeyModal]);

  const handleApplyPastedAnswerKey = async () => {
    const firstNum = flatRows[0]?.question.number ?? 1;
    const parsed = parseRawAnswerKey(rawKeyInput, firstNum);
    if (parsed.count === 0) {
      setKeyNotice('Chưa nhận diện được đáp án hợp lệ (VD: 1A 2B 3C hoặc 1. A 2. B).');
      return;
    }

    let matched = 0;
    const updatedExam: ExamSet = {
      ...liveExam,
      groups: liveExam.groups.map((g) => ({
        ...g,
        questions: g.questions.map((q) => {
          const found = parsed.answers[q.number];
          if (!found) return q;
          matched += 1;
          return {
            ...q,
            correctAnswer: g.part === 2 && found === 'D' ? 'A' : found,
          };
        }),
      })),
    };

    setLiveExam(updatedExam);
    await onUpdateExam(updatedExam);
    setKeyNotice(`Đã cập nhật ${matched} đáp án chuẩn (0 Token AI)!`);
    setTimeout(() => {
      setShowKeyModal(false);
      setKeyNotice(null);
    }, 1000);
  };

  const answeredCount = Object.keys(answers).length;
  const visibleRows = useMemo(
    () =>
      partFilter === 'all'
        ? flatRows
        : flatRows.filter((r) => r.group.part === partFilter),
    [flatRows, partFilter]
  );

  const hasListening = initialSession.selectedParts.some(isListeningPart);
  const firstListeningGroup =
    activeGroups.find((g) => isListeningPart(g.part)) ?? activeGroups[0];
  const onIos = useMemo(() => isIosDevice(), []);

  const globalTimerTone =
    remainingSeconds <= 180
      ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
      : remainingSeconds <= 600
        ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
        : 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700';

  return (
    <div className="space-y-4 pb-8">
      <input
        ref={pdfPickerRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleAttachPdfFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={audioPickerRef}
        type="file"
        accept="audio/mpeg,audio/wav,.mp3,.wav"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onAttachAudioToExam(liveExam, f);
          e.target.value = '';
        }}
      />

      {/* Sticky Top Control Bar (notch-safe on iPhone 11 Pro Max) */}
      <div className="sticky safe-sticky-exam z-30 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              persistNow();
              onExit();
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Lưu &amp; Thoát
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                Phiếu trả lời 0-Token
              </span>
              <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {liveExam.title}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Đã tô <b>{answeredCount}/{flatRows.length}</b> câu • Phím tắt: <code>A/B/C/D</code> tự nhảy câu, <code>↑/↓</code>, <code>F</code> gắn cờ
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold ${globalTimerTone}`}
          >
            <Timer className="h-4 w-4" />
            {formatDurationClock(remainingSeconds)}
          </div>

          <button
            type="button"
            onClick={() => setShowKeyModal(true)}
            className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
            title="Dán hoặc sửa bảng đáp án cuối sách (1A 2B 3C...)"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Nạp/Sửa đáp án</span>
          </button>

          {initialSession.mode === 'practice' && (
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
            >
              {isPaused ? <Play className="h-3.5 w-3.5 text-emerald-500" /> : <Pause className="h-3.5 w-3.5" />}
              {isPaused ? 'Tiếp tục' : 'Tạm dừng'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white shadow-sm"
          >
            <Send className="h-3.5 w-3.5" />
            Chấm bài (0 Token)
          </button>
        </div>
      </div>

      {/* Audio Player Bar (Full ETS MP3 with optional Strict Listening Exam Mode!) */}
      {hasListening && (
        <div>
          {liveExam.audioBlobId && firstListeningGroup ? (
            <LocalAudioPlayer
              audioBlobId={liveExam.audioBlobId}
              group={firstListeningGroup}
              apiKey={settings.apiKey}
              onAttachAudioFile={(file) => onAttachAudioToExam(liveExam, file)}
              onOpenApiKeyModal={onOpenApiKeyModal}
              strictExamMode={Boolean(initialSession.strictListeningExam)}
              keyboardActive={false}
            />
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/20 px-4 py-3 text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                Chưa gắn file MP3 cho đề này (bạn có thể chọn trực tiếp file <code>.mp3</code> từ thư mục ETS / YBM / TNT).
              </span>
              <button
                type="button"
                onClick={() => audioPickerRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
              >
                <FileAudio className="h-3.5 w-3.5" /> Gắn file MP3 ngay
              </button>
            </div>
          )}
        </div>
      )}

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1">
        <button
          type="button"
          onClick={() => setMobilePane('pdf')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
            mobilePane === 'pdf'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <FileText className="h-3.5 w-3.5" /> Đề thi PDF
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('sheet')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold ${
            mobilePane === 'sheet'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5" /> Phiếu tô ({answeredCount}/{flatRows.length})
        </button>
      </div>

      {/* Main Split Workspace: Left PDF Reader + Right ETS OMR Answer Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Built-in PDF Viewer */}
        <div
          className={`lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm ${
            mobilePane === 'pdf' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-4 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 truncate">
              <FileText className="h-4 w-4 text-rose-500 shrink-0" />
              {pdfFileName}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => pdfPickerRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100"
              >
                <Upload className="h-3 w-3" /> {pdfUrl ? 'Đổi PDF' : 'Chọn file PDF'}
              </button>
              {pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                >
                  <ExternalLink className="h-3 w-3" /> Mở tab riêng
                </a>
              )}
            </div>
          </div>

          {pdfUrl ? (
            <div className="flex flex-col">
              {onIos && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <span className="leading-snug">
                    <b>Mẹo iPhone Safari:</b> Safari giới hạn cuộn PDF nhiều trang trong khung nhúng — bấm nút bên phải để mở toàn màn hình cuộn mượt &amp; phóng to!
                  </span>
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Mở PDF cuộn đủ trang
                  </a>
                </div>
              )}
              <iframe
                src={`${pdfUrl}#view=FitH`}
                title={pdfFileName}
                className="w-full h-[65dvh] sm:h-[74vh] min-h-[420px] bg-slate-100 dark:bg-slate-950"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-[520px] p-8 text-center space-y-3 bg-slate-50/70 dark:bg-slate-950/40">
              <FileText className="h-12 w-12 text-slate-300 dark:text-slate-600" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Chưa nạp file PDF (hoặc bạn đang xem đề bằng sách giấy ngoài)
              </div>
              <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                Bạn có thể mở trực tiếp file PDF bộ <b>ETS 2023 / YBM 2025 / TNT TOEIC</b> ngay tại khung này để đọc song song với phiếu tô đáp án bên phải — hoàn toàn offline, <b>0 Token AI</b>!
              </p>
              <button
                type="button"
                onClick={() => pdfPickerRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Upload className="h-4 w-4" /> Mở file PDF đề thi từ máy
              </button>
            </div>
          )}
        </div>

        {/* RIGHT PANE: ETS Bubble Answer Sheet */}
        <div
          className={`lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col max-h-[74dvh] lg:max-h-[78vh] ${
            mobilePane === 'sheet' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Part Filter Tabs */}
          <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-900 dark:text-white">
                Phiếu tô đáp án chuẩn ETS
              </span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {answeredCount}/{flatRows.length} câu
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setPartFilter('all')}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                  partFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Tất cả
              </button>
              {initialSession.selectedParts.map((p) => {
                const pRows = flatRows.filter((r) => r.group.part === p);
                const pDone = pRows.filter((r) => Boolean(answers[r.question.id])).length;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPartFilter(p)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                      partFilter === p
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    P{p} ({pDone}/{pRows.length})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Bubble Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 px-3 py-1">
            {visibleRows.map(({ question, group, flatIndex }) => {
              const chosen = answers[question.id];
              const isFocused = flatIndex === focusedIndex;
              const isFlagged = flaggedIds.includes(question.id);
              const struck = strikethroughs[question.id] ?? [];
              const opts: AnswerOption[] =
                question.options.D !== undefined ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
              const isPracticeReveal =
                initialSession.mode === 'practice' && Boolean(chosen);

              return (
                <div
                  key={question.id}
                  onClick={() => setFocusedIndex(flatIndex)}
                  className={`flex items-center justify-between gap-2 py-2 px-2 rounded-xl transition-colors cursor-pointer ${
                    isFocused
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 ring-1 ring-indigo-400/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-[72px]">
                    <span
                      className={`inline-flex h-6 w-9 items-center justify-center rounded-md font-mono text-xs font-extrabold ${
                        chosen
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {question.number}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      P{group.part}
                    </span>
                  </div>

                  {/* Circular OMR Bubbles (40px thumb-friendly touch targets on iPhone 11 Pro Max) */}
                  <div className="flex items-center gap-2 sm:gap-2">
                    {opts.map((opt) => {
                      const isSel = chosen === opt;
                      const isStruck = struck.includes(opt);
                      const isRight = question.correctAnswer === opt;

                      let bubbleCls =
                        'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-indigo-500';
                      if (isPracticeReveal) {
                        if (isRight) {
                          bubbleCls = 'border-emerald-600 bg-emerald-600 text-white';
                        } else if (isSel && !isRight) {
                          bubbleCls = 'border-rose-600 bg-rose-600 text-white';
                        }
                      } else if (isSel) {
                        bubbleCls = 'border-indigo-600 bg-indigo-600 text-white shadow-sm';
                      } else if (isStruck) {
                        bubbleCls =
                          'border-slate-200 dark:border-slate-700 text-slate-300 dark:text-slate-600 line-through opacity-50';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFocusedIndex(flatIndex);
                            setAnswers((prev) => ({ ...prev, [question.id]: opt }));
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setStrikethroughs((prev) => {
                              const cur = prev[question.id] ?? [];
                              return {
                                ...prev,
                                [question.id]: cur.includes(opt)
                                  ? cur.filter((x) => x !== opt)
                                  : [...cur, opt],
                              };
                            });
                          }}
                          title="Click chọn đáp án • Chuột phải gạch loại trừ"
                          className={`flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-all active:scale-95 ${bubbleCls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {/* Flag */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFlaggedIds((prev) =>
                        prev.includes(question.id)
                          ? prev.filter((id) => id !== question.id)
                          : [...prev, question.id]
                      );
                    }}
                    className={`rounded-lg p-1.5 ${
                      isFlagged
                        ? 'text-amber-500 bg-amber-100 dark:bg-amber-950/60'
                        : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'
                    }`}
                    title="Gắn cờ xem lại (F)"
                  >
                    <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Paste / Edit Answer Key Modal (Zero-Token) */}
      {showKeyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setShowKeyModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Nạp / Cập nhật bảng đáp án chuẩn (0 Token AI)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Copy đáp án cuối sách ETS / YBM / TNT dán vào đây theo bất kỳ dạng nào: <code>1A 2C 3B</code>, <code>1. A 2. B</code>, hoặc chuỗi chữ <code>A C B D...</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <textarea
              rows={6}
              value={rawKeyInput}
              onChange={(e) => setRawKeyInput(e.target.value)}
              placeholder="Ví dụ:\n1A 2C 3B 4D 5A 6B\n7C 8A 9B 10C..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />

            {keyNotice && (
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {keyNotice}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => void handleApplyPastedAnswerKey()}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white"
              >
                Cập nhật bảng đáp án
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Chấm điểm Phiếu trả lời?
            </h2>
            <div className="space-y-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Đã tô đáp án:</span>
                <b>
                  {answeredCount} / {flatRows.length} câu
                </b>
              </div>
              <div className="flex justify-between">
                <span>Bỏ trống:</span>
                <b className={flatRows.length - answeredCount > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  {flatRows.length - answeredCount} câu
                </b>
              </div>
              <div className="flex justify-between">
                <span>Câu gắn cờ:</span>
                <b className="text-amber-600">{flaggedIds.length}</b>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Nếu bạn chưa dán đáp án cuối sách lúc tạo phiếu, hãy bấm nút <b>&ldquo;Nạp/Sửa đáp án&rdquo;</b> trước khi chấm để điểm quy đổi ETS chính xác nhé!
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Quay lại
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSubmitConfirm(false);
                  void handleFinalizeSubmit();
                }}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-bold text-white"
              >
                Chấm điểm ETS ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
