import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  FileAudio,
  Loader2,
  Lock,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Volume2,
} from 'lucide-react';
import type { AudioScriptLine, QuestionGroup } from '../types/toeic';
import { getMediaBlob } from '../db/storage';
import { sliceAudioBlobToWavBase64 } from '../utils/audioClipEncoder';
import { extractTranscriptFromAudioWav } from '../services/geminiService';

interface LocalAudioPlayerProps {
  audioBlobId: string;
  group: QuestionGroup;
  apiKey?: string;
  onUpdateGroupTiming?: (
    groupId: string,
    startTime?: number,
    endTime?: number
  ) => void;
  onTranscriptExtracted?: (groupId: string, script: AudioScriptLine[]) => void;
  onAttachAudioFile?: (file: File) => Promise<void>;
  onOpenApiKeyModal?: () => void;
  compact?: boolean;
  /** When true (in ExamRoom), binds Space (play/pause) and J (-5s seek) */
  keyboardActive?: boolean;
  /** Feature D: Strict Listening Exam Mode — plays continuously at 1.0x, locks pause & seeking */
  strictExamMode?: boolean;
}

function fmtSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LocalAudioPlayer: React.FC<LocalAudioPlayerProps> = ({
  audioBlobId,
  group,
  apiKey,
  onUpdateGroupTiming,
  onTranscriptExtracted,
  onAttachAudioFile,
  onOpenApiKeyModal,
  compact = false,
  keyboardActive = false,
  strictExamMode = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const filePickerRef = useRef<HTMLInputElement | null>(null);

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [blobRef, setBlobRef] = useState<Blob | null>(null);
  const [fileName, setFileName] = useState<string>('Audio MP3 cục bộ');
  const [missingBlob, setMissingBlob] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [strictUnlocked, setStrictUnlocked] = useState(false);
  const [hasStartedStrict, setHasStartedStrict] = useState(false);

  const isStrictLocked = strictExamMode && !strictUnlocked;

  // Manual A–B Loop
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [isLoopEnabled, setIsLoopEnabled] = useState(false);

  // AI Audio Transcript extraction (safe Web Audio WAV slice — NEVER blob.slice)
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [timingNotice, setTimingNotice] = useState<string | null>(null);

  // Load Blob from IndexedDB
  useEffect(() => {
    let url: string | null = null;
    let active = true;

    async function load() {
      setMissingBlob(false);
      const rec = await getMediaBlob(audioBlobId);
      if (!active) return;
      if (!rec?.blob) {
        setAudioUrl(null);
        setBlobRef(null);
        setMissingBlob(true);
        return;
      }
      url = URL.createObjectURL(rec.blob);
      setBlobRef(rec.blob);
      setFileName(rec.name || 'Audio MP3 cục bộ');
      setAudioUrl(url);
    }

    void load();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [audioBlobId]);

  // Keep playbackRate synced on <audio> (force 1.0x in Strict Exam Mode)
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = isStrictLocked ? 1.0 : playbackRate;
    }
  }, [playbackRate, audioUrl, isStrictLocked]);

  // Jump to group's saved audioStartTime when switching groups
  const prevGroupRef = useRef<string>(group.id);
  useEffect(() => {
    if (prevGroupRef.current !== group.id) {
      prevGroupRef.current = group.id;
      if (
        audioRef.current &&
        group.audioStartTime !== undefined &&
        Number.isFinite(group.audioStartTime)
      ) {
        audioRef.current.currentTime = group.audioStartTime;
        setCurrentTime(group.audioStartTime);
      }
      // Reset manual loop when moving to another group
      setIsLoopEnabled(false);
      setLoopA(null);
      setLoopB(null);
    }
  }, [group.id, group.audioStartTime]);

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      if (isStrictLocked) setHasStartedStrict(true);
      void el.play().catch(() => {});
    } else if (!isStrictLocked) {
      el.pause();
    }
  }, [isStrictLocked]);

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      if (isStrictLocked) return;
      const el = audioRef.current;
      if (!el) return;
      const next = Math.max(0, Math.min(el.duration || 0, el.currentTime + deltaSeconds));
      el.currentTime = next;
      setCurrentTime(next);
    },
    [isStrictLocked]
  );

  const jumpToTime = useCallback(
    (targetSec: number, autoPlay = false) => {
      if (isStrictLocked) return;
      const el = audioRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(el.duration || targetSec, targetSec));
      el.currentTime = clamped;
      setCurrentTime(clamped);
      if (autoPlay) {
        void el.play().catch(() => {});
      }
    },
    [isStrictLocked]
  );

  // Optional keyboard bindings (Space = play/pause, J = -5s; locked during Strict Exam Mode)
  useEffect(() => {
    if (!keyboardActive || !audioUrl || isStrictLocked) return;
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
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toUpperCase() === 'J') {
        e.preventDefault();
        seekBy(-5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboardActive, audioUrl, isStrictLocked, togglePlay, seekBy]);

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (!el) return;
    const t = el.currentTime;
    setCurrentTime(t);

    if (
      isLoopEnabled &&
      loopA !== null &&
      loopB !== null &&
      loopB > loopA + 0.3 &&
      t >= loopB
    ) {
      el.currentTime = loopA;
      setCurrentTime(loopA);
    }
  };

  const handleSetLoopA = () => {
    const t = audioRef.current?.currentTime ?? currentTime;
    setLoopA(t);
    if (loopB !== null && loopB <= t) {
      setLoopB(null);
      setIsLoopEnabled(false);
    }
  };

  const handleSetLoopB = () => {
    const t = audioRef.current?.currentTime ?? currentTime;
    const a = loopA ?? Math.max(0, t - 8);
    if (t <= a + 0.5) {
      setTimingNotice('Điểm B phải nằm sau điểm A ít nhất 1 giây.');
      setTimeout(() => setTimingNotice(null), 2500);
      return;
    }
    setLoopA(a);
    setLoopB(t);
    setIsLoopEnabled(true);
    jumpToTime(a, true);
  };

  const handleClearLoop = () => {
    setLoopA(null);
    setLoopB(null);
    setIsLoopEnabled(false);
  };

  const handleTagGroupStart = () => {
    if (!onUpdateGroupTiming) return;
    const t = Math.floor(audioRef.current?.currentTime ?? currentTime);
    const nextEnd =
      group.audioEndTime !== undefined && group.audioEndTime > t
        ? group.audioEndTime
        : undefined;
    onUpdateGroupTiming(group.id, t, nextEnd);
    setTimingNotice(`Đã gắn mốc Start nhóm câu tại ${fmtSec(t)}!`);
    setTimeout(() => setTimingNotice(null), 2200);
  };

  const handleTagGroupEnd = () => {
    if (!onUpdateGroupTiming) return;
    const t = Math.ceil(audioRef.current?.currentTime ?? currentTime);
    const nextStart =
      group.audioStartTime !== undefined && group.audioStartTime < t
        ? group.audioStartTime
        : Math.max(0, t - 30);
    onUpdateGroupTiming(group.id, nextStart, t);
    setTimingNotice(`Đã gắn mốc nhóm câu ${fmtSec(nextStart)} → ${fmtSec(t)}!`);
    setTimeout(() => setTimingNotice(null), 2200);
  };

  const handlePlayGroupSegment = () => {
    if (group.audioStartTime === undefined) return;
    if (group.audioEndTime !== undefined && group.audioEndTime > group.audioStartTime) {
      setLoopA(group.audioStartTime);
      setLoopB(group.audioEndTime);
      setIsLoopEnabled(true);
    }
    jumpToTime(group.audioStartTime, true);
  };

  const handleAiExtractSegmentTranscript = async () => {
    if (!blobRef || !onTranscriptExtracted) return;
    if (!apiKey?.trim()) {
      setExtractError('Cần nhập Gemini API Key để AI nghe và bóc transcript đoạn MP3 này.');
      return;
    }

    // Choose range: A-B loop > Group start/end > 45s window from current time
    const startSec =
      loopA !== null && loopB !== null
        ? loopA
        : group.audioStartTime !== undefined && group.audioEndTime !== undefined
          ? group.audioStartTime
          : Math.max(0, currentTime);
    const endSec =
      loopA !== null && loopB !== null
        ? loopB
        : group.audioStartTime !== undefined && group.audioEndTime !== undefined
          ? group.audioEndTime
          : Math.min(duration || startSec + 45, startSec + 45);

    setExtractError(null);
    setIsExtracting(true);
    try {
      const { base64Wav } = await sliceAudioBlobToWavBase64(
        blobRef,
        startSec,
        endSec,
        120
      );
      const script = await extractTranscriptFromAudioWav(apiKey, {
        base64Wav,
        part: group.part,
        groupId: group.id,
      });
      onTranscriptExtracted(group.id, script);
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Không thể bóc transcript từ đoạn audio này.'
      );
    } finally {
      setIsExtracting(false);
    }
  };

  if (missingBlob) {
    return (
      <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/35 p-4 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            <b>Thiếu file Audio MP3 cục bộ</b> (có thể bạn vừa khôi phục bản sao lưu JSON sang thiết bị mới). Hãy gắn lại file <code>.mp3/.wav</code> gốc từ máy để phát tiếp!
          </div>
        </div>
        {onAttachAudioFile && (
          <div>
            <input
              ref={filePickerRef}
              type="file"
              accept="audio/mpeg,audio/wav,.mp3,.wav"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onAttachAudioFile(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => filePickerRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              <Upload className="h-3.5 w-3.5" />
              Gắn lại file Audio MP3
            </button>
          </div>
        )}
      </div>
    );
  }

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const loopAPct = duration > 0 && loopA !== null ? (loopA / duration) * 100 : null;
  const loopBPct = duration > 0 && loopB !== null ? (loopB / duration) * 100 : null;

  return (
    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-gradient-to-br from-emerald-50/70 to-white dark:from-emerald-950/25 dark:to-slate-900 p-4 shadow-sm space-y-3">
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          playsInline
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            setDuration(el.duration || 0);
            el.playbackRate = playbackRate;
            if (group.audioStartTime !== undefined && group.audioStartTime < el.duration) {
              el.currentTime = group.audioStartTime;
              setCurrentTime(group.audioStartTime);
            }
          }}
          onTimeUpdate={handleTimeUpdate}
        />
      )}

      {/* Strict Listening Exam Mode Banner */}
      {isStrictLocked && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-1.5 font-bold">
            <Lock className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              Chế độ Nghe thi thật ETS: Chạy liền mạch 1.0x — Đã khóa Tạm dừng &amp; Tua lại!
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Mở khóa trình phát âm thanh? (Bài thi sẽ không còn ở chế độ nghe thi thật nghiêm ngặt nữa)'
                )
              ) {
                setStrictUnlocked(true);
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-700 bg-white/80 dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100"
          >
            <Unlock className="h-3 w-3" /> Mở khóa
          </button>
        </div>
      )}

      {/* Top Info + Speed */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <FileAudio className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-emerald-950 dark:text-emerald-100">
              {fileName}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {isStrictLocked
                ? 'Thi nghe thật chuẩn ETS (1.0x cố định)'
                : 'Trình phát MP3 cục bộ (ETS / YBM / TNT)'}
            </div>
          </div>
        </div>

        {/* Speed Selector (hidden/locked in Strict Exam Mode) */}
        {isStrictLocked ? (
          <span className="rounded-lg bg-rose-100 dark:bg-rose-950/60 px-2.5 py-1 font-mono text-[11px] font-bold text-rose-700 dark:text-rose-300">
            1.0x LOCKED
          </span>
        ) : (
          <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1 text-xs">
            {[0.8, 1.0, 1.2].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setPlaybackRate(r)}
                className={`rounded-lg px-2 py-0.5 font-mono font-bold transition-colors ${
                  playbackRate === r
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {r.toFixed(1)}x
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Transport + Scrubber */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!audioUrl || (isStrictLocked && hasStartedStrict && isPlaying)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            {isPlaying ? (
              isStrictLocked ? (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Đang phát liền mạch...
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  Tạm dừng
                </>
              )
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                {isStrictLocked ? 'Bắt đầu phát đề Nghe (1 lượt)' : 'Phát MP3'}
              </>
            )}
          </button>

          {!isStrictLocked && (
            <>
              <button
                type="button"
                onClick={() => seekBy(-5)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Tua lùi 5 giây (Phím J)"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                -5s
              </button>

              <button
                type="button"
                onClick={() => seekBy(5)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Tua tới 5 giây"
              >
                +5s
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <div className="ml-auto flex items-center gap-1.5 font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
            <Volume2 className={`h-3.5 w-3.5 ${isPlaying ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`} />
            <span>{fmtSec(currentTime)}</span>
            <span className="text-slate-400">/</span>
            <span className="text-slate-500 dark:text-slate-400">{fmtSec(duration)}</span>
          </div>
        </div>

        {/* Interactive Timeline with A-B Loop Highlight (generous thumb touch target for iPhone) */}
        <div className="relative py-2.5">
          <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            {!isStrictLocked && loopAPct !== null && loopBPct !== null && (
              <div
                className="absolute inset-y-0 bg-amber-400/60 dark:bg-amber-500/50"
                style={{
                  left: `${loopAPct}%`,
                  width: `${Math.max(0.5, loopBPct - loopAPct)}%`,
                }}
              />
            )}
            <div
              className="absolute inset-y-0 left-0 bg-emerald-600 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
          {!isStrictLocked && (
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={(e) => jumpToTime(Number(e.target.value))}
              aria-label="Audio timeline"
              className="absolute -inset-y-1 inset-x-0 h-10 w-full cursor-pointer opacity-0"
            />
          )}
        </div>
      </div>

      {/* Manual A–B Loop Controls (hidden during Strict Exam Mode) */}
      {!isStrictLocked && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1 border-t border-emerald-200/60 dark:border-emerald-900/50">
          <span className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300 mr-1">
            <Repeat className={`h-3.5 w-3.5 ${isLoopEnabled ? 'text-amber-500' : 'text-slate-400'}`} />
            Lặp A–B:
          </span>

          <button
            type="button"
            onClick={handleSetLoopA}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition-colors ${
              loopA !== null
                ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
            }`}
          >
            Đặt A {loopA !== null ? `(${fmtSec(loopA)})` : ''}
          </button>

          <button
            type="button"
            onClick={handleSetLoopB}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition-colors ${
              loopB !== null
                ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
            }`}
          >
            Đặt B {loopB !== null ? `(${fmtSec(loopB)})` : ''}
          </button>

          {loopA !== null && loopB !== null && (
            <>
              <button
                type="button"
                onClick={() => setIsLoopEnabled((v) => !v)}
                className={`rounded-lg px-2.5 py-1 font-bold ${
                  isLoopEnabled
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {isLoopEnabled ? 'Đang lặp A–B' : 'Bật lặp'}
              </button>
              <button
                type="button"
                onClick={handleClearLoop}
                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                title="Xóa lặp A–B"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}

      {/* 1-click QuestionGroup Timestamp Tagging + AI Transcript Slice (hidden during Strict Exam Mode) */}
      {!compact && !isStrictLocked && onUpdateGroupTiming && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200/60 dark:border-emerald-900/50 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300">
              <Bookmark className="h-3.5 w-3.5 text-indigo-500" />
              Mốc nhóm câu:
            </span>
            <button
              type="button"
              onClick={handleTagGroupStart}
              className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 px-2.5 py-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
              title="Gắn thời điểm hiện tại làm điểm bắt đầu audio cho nhóm câu này"
            >
              Gắn Start ({group.audioStartTime !== undefined ? fmtSec(group.audioStartTime) : '--:--'})
            </button>
            <button
              type="button"
              onClick={handleTagGroupEnd}
              className="rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 px-2.5 py-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
              title="Gắn thời điểm hiện tại làm điểm kết thúc audio cho nhóm câu này"
            >
              Gắn End ({group.audioEndTime !== undefined ? fmtSec(group.audioEndTime) : '--:--'})
            </button>
            {group.audioStartTime !== undefined && (
              <button
                type="button"
                onClick={handlePlayGroupSegment}
                className="rounded-lg bg-indigo-600 px-2.5 py-1 font-bold text-white hover:bg-indigo-700"
              >
                Nghe đoạn nhóm
              </button>
            )}
          </div>

          {onTranscriptExtracted && (
            <button
              type="button"
              disabled={isExtracting || !blobRef}
              onClick={() => void handleAiExtractSegmentTranscript()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-2.5 py-1 font-bold text-white hover:bg-violet-700 disabled:opacity-50"
              title="Giải mã đoạn A-B hoặc mốc nhóm câu sang WAV sạch bằng Web Audio API rồi gửi Gemini bóc Interactive Transcript + Dictation"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Đang bóc transcript...
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3" />
                  AI Bóc Transcript đoạn này
                </>
              )}
            </button>
          )}
        </div>
      )}

      {compact && group.audioStartTime !== undefined && (
        <div className="flex items-center gap-2 text-xs pt-1">
          <button
            type="button"
            onClick={handlePlayGroupSegment}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white hover:bg-indigo-700"
          >
            <Bookmark className="h-3 w-3" />
            Phát đúng đoạn câu này ({fmtSec(group.audioStartTime)}
            {group.audioEndTime !== undefined ? ` → ${fmtSec(group.audioEndTime)}` : ''})
          </button>
        </div>
      )}

      {timingNotice && (
        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          ✓ {timingNotice}
        </div>
      )}

      {extractError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          <span>{extractError}</span>
          {onOpenApiKeyModal && extractError.includes('API Key') && (
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
            >
              Nhập API Key
            </button>
          )}
        </div>
      )}
    </div>
  );
};
