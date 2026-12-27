import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Mic,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { AccentType, AudioScriptLine } from '../types/toeic';
import { speakSingleText, stopTts } from '../utils/ttsEngine';

interface ShadowingLabProps {
  lines?: AudioScriptLine[];
  compact?: boolean;
  onClose?: () => void;
}

const DEFAULT_SHADOWING_LINES: AudioScriptLine[] = [
  {
    id: 'sh-1',
    speaker: 'Part 2 (US)',
    gender: 'female',
    accent: 'US',
    text: 'Could you forward the revised quarterly budget before the afternoon briefing?',
  },
  {
    id: 'sh-2',
    speaker: 'Part 2 (UK)',
    gender: 'male',
    accent: 'UK',
    text: 'Actually, the procurement manager has already approved our supplier contract.',
  },
  {
    id: 'sh-3',
    speaker: 'Part 3 (AU)',
    gender: 'female',
    accent: 'AU',
    text: 'We noticed a slight delay in the shipment arriving from the coastal warehouse.',
  },
  {
    id: 'sh-4',
    speaker: 'Part 3 (CA)',
    gender: 'male',
    accent: 'CA',
    text: 'I will check with the logistics coordinator and send you an updated itinerary.',
  },
  {
    id: 'sh-5',
    speaker: 'Part 4 (US)',
    gender: 'female',
    accent: 'US',
    text: 'Attention passengers: complimentary shuttle buses depart outside Terminal B every fifteen minutes.',
  },
  {
    id: 'sh-6',
    speaker: 'Part 4 (UK)',
    gender: 'male',
    accent: 'UK',
    text: 'Thank you for attending today\'s annual innovation summit at the Grand Harbor Center.',
  },
  {
    id: 'sh-7',
    speaker: 'Part 3 (US)',
    gender: 'female',
    accent: 'US',
    text: 'All reimbursement receipts must be uploaded to the payroll portal by Friday evening.',
  },
  {
    id: 'sh-8',
    speaker: 'Part 4 (AU)',
    gender: 'male',
    accent: 'AU',
    text: 'Due to scheduled maintenance, the east wing elevator will remain closed until noon.',
  },
  {
    id: 'sh-9',
    speaker: 'Part 2 (US)',
    gender: 'male',
    accent: 'US',
    text: 'Do you happen to know whether the legal team has finalized the non-disclosure agreement?',
  },
  {
    id: 'sh-10',
    speaker: 'Part 2 (UK)',
    gender: 'female',
    accent: 'UK',
    text: 'I would check with the operations director since she oversaw the vendor audit.',
  },
  {
    id: 'sh-11',
    speaker: 'Part 3 (CA)',
    gender: 'female',
    accent: 'CA',
    text: 'Even though the manufacturer lowered the unit price, the minimum order quantity doubled.',
  },
  {
    id: 'sh-12',
    speaker: 'Part 3 (US)',
    gender: 'male',
    accent: 'US',
    text: 'Let us postpone the software rollout by forty-eight hours to resolve the login glitch.',
  },
  {
    id: 'sh-13',
    speaker: 'Part 4 (UK)',
    gender: 'female',
    accent: 'UK',
    text: 'Please retain your admission badge if you intend to leave the exhibition hall for lunch.',
  },
  {
    id: 'sh-14',
    speaker: 'Part 4 (AU)',
    gender: 'male',
    accent: 'AU',
    text: 'Severe coastal winds have forced ferry operators to suspend all evening departures.',
  },
  {
    id: 'sh-15',
    speaker: 'Part 3 (US)',
    gender: 'female',
    accent: 'US',
    text: 'Because ninety-five managers registered, we need to upgrade to the Premier package.',
  },
  {
    id: 'sh-16',
    speaker: 'Part 2 (CA)',
    gender: 'male',
    accent: 'CA',
    text: 'Have you considered switching to a hybrid work schedule to cut commuting expenses?',
  },
  {
    id: 'sh-17',
    speaker: 'Part 4 (US)',
    gender: 'female',
    accent: 'US',
    text: 'Our renovated botanical conservatory features climate-controlled galleries and rooftop dining.',
  },
  {
    id: 'sh-18',
    speaker: 'Part 3 (UK)',
    gender: 'male',
    accent: 'UK',
    text: 'I was going to courier the signed lease, but scanning it electronically will be much faster.',
  },
  {
    id: 'sh-19',
    speaker: 'Part 4 (CA)',
    gender: 'female',
    accent: 'CA',
    text: 'Eligible applicants must hold a valid accounting certification and five years of audit experience.',
  },
  {
    id: 'sh-20',
    speaker: 'Part 3 (AU)',
    gender: 'male',
    accent: 'AU',
    text: 'Before we approve the quarterly forecast, could finance verify the overseas shipping surcharge?',
  },
];

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9']/g, '');
}

function compareSpokenToExpected(expected: string, spoken: string) {
  const expWords = expected.trim().split(/\s+/).filter(Boolean);
  const spkWords = spoken
    .trim()
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean);

  const m = expWords.length;
  const n = spkWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (normalizeWord(expWords[i - 1]) === spkWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const matchedExpIndices = new Set<number>();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (normalizeWord(expWords[i - 1]) === spkWords[j - 1]) {
      matchedExpIndices.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const accuracy = m > 0 ? Math.round((matchedExpIndices.size / m) * 100) : 0;
  return {
    words: expWords.map((word, idx) => ({
      word,
      matched: matchedExpIndices.has(idx),
    })),
    matchedCount: matchedExpIndices.size,
    totalCount: m,
    accuracy,
  };
}

export const ShadowingLab: React.FC<ShadowingLabProps> = ({
  lines,
  compact = false,
  onClose,
}) => {
  const activeLines = lines && lines.length > 0 ? lines : DEFAULT_SHADOWING_LINES;
  const [idx, setIdx] = useState(0);
  const [rate, setRate] = useState(0.95);
  const [accentOverride, setAccentOverride] = useState<AccentType | 'auto'>('auto');
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<SpeechRecLike | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);

  const safeIdx = Math.min(idx, Math.max(0, activeLines.length - 1));
  const currentLine = activeLines[safeIdx];
  const hasSpeechRec = Boolean(getSpeechRecognitionCtor());

  const cleanupRecording = () => {
    try {
      speechRecRef.current?.stop();
    } catch {
      // ignore
    }
    speechRecRef.current = null;

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  useEffect(() => {
    return () => {
      cleanupRecording();
      stopTts();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const comparison = useMemo(() => {
    if (!currentLine || !spokenTranscript.trim()) return null;
    return compareSpokenToExpected(currentLine.text, spokenTranscript);
  }, [currentLine, spokenTranscript]);

  if (!currentLine) return null;

  const playModelVoice = () => {
    speakSingleText(currentLine.text, {
      rate,
      accent: accentOverride === 'auto' ? currentLine.accent ?? 'US' : accentOverride,
      gender: currentLine.gender,
    });
  };

  const startRecording = async () => {
    setMicError(null);
    setSpokenTranscript('');
    stopTts();

    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError(
        'Trình duyệt không hỗ trợ ghi âm Micro (cần mở qua HTTPS hoặc localhost).'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredMimeTypes = [
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder !== 'undefined' &&
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredMimeTypes.find((m) => MediaRecorder.isTypeSupported(m))
          : undefined;

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (chunksRef.current.length > 0) {
          const finalType = recorder.mimeType || supportedMime || 'audio/mp4';
          const blob = new Blob(chunksRef.current, { type: finalType });
          setRecordedUrl(URL.createObjectURL(blob));
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.start();
      setIsRecording(true);

      // Start Speech Recognition in parallel for automatic pronunciation word matching
      const RecCtor = getSpeechRecognitionCtor();
      if (RecCtor) {
        const rec = new RecCtor();
        rec.lang =
          accentOverride === 'UK' || (accentOverride === 'auto' && currentLine.accent === 'UK')
            ? 'en-GB'
            : accentOverride === 'AU' ||
                (accentOverride === 'auto' && currentLine.accent === 'AU')
              ? 'en-AU'
              : 'en-US';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (ev) => {
          let full = '';
          for (let k = 0; k < ev.results.length; k++) {
            full += (ev.results[k][0]?.transcript ?? '') + ' ';
          }
          setSpokenTranscript(full.trim());
        };
        rec.onerror = () => {
          // Speech recognition is optional; MediaRecorder still captures audio cleanly
        };
        try {
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // ignore
        }
      }
    } catch {
      setMicError(
        'Không truy cập được Micro. Hãy cho phép quyền Micro trên trình duyệt rồi bấm Thu âm lại!'
      );
      cleanupRecording();
    }
  };

  const stopRecording = () => {
    cleanupRecording();
  };

  const goLine = (next: number) => {
    cleanupRecording();
    stopTts();
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    setSpokenTranscript('');
    setMicError(null);
    setIdx(Math.max(0, Math.min(activeLines.length - 1, next)));
  };

  return (
    <div
      className={`rounded-2xl border-2 border-sky-200 dark:border-sky-800/70 bg-gradient-to-br from-sky-50/70 to-white dark:from-sky-950/30 dark:to-slate-900 ${
        compact ? 'p-4' : 'p-5'
      } shadow-sm space-y-4`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-600 text-white">
            <Mic className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-sky-950 dark:text-sky-100">
              Phòng luyện Nhại giọng (Shadowing Recorder)
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Câu {safeIdx + 1}/{activeLines.length} • {currentLine.speaker} • Nghe mẫu → Ghi âm nhại lại → So sánh từng từ
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={accentOverride}
            onChange={(e) => setAccentOverride(e.target.value as AccentType | 'auto')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-bold"
          >
            <option value="auto">Giọng gốc ({currentLine.accent ?? 'US'})</option>
            <option value="US">Giọng Mỹ (US)</option>
            <option value="UK">Giọng Anh (UK)</option>
            <option value="AU">Giọng Úc (AU)</option>
          </select>

          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px]">
            {[0.8, 0.95, 1.1].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                className={`rounded-md px-1.5 py-0.5 font-mono font-semibold ${
                  rate === r ? 'bg-sky-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>

          {onClose && (
            <button
              type="button"
              onClick={() => {
                cleanupRecording();
                stopTts();
                onClose();
              }}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Target Sentence Card (highlighted after speech recognition) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-4 space-y-2">
        {comparison ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Độ khớp phát âm:{' '}
                <span
                  className={
                    comparison.accuracy >= 80
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : comparison.accuracy >= 55
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }
                >
                  {comparison.accuracy}% ({comparison.matchedCount}/{comparison.totalCount} từ rõ âm)
                </span>
              </span>
              <span className="text-[10px] text-slate-400">
                Xanh: rõ âm • Vàng gạch chân: cần đọc rõ hơn
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 leading-relaxed">
              {comparison.words.map((w, i) => (
                <span
                  key={i}
                  className={`rounded-md px-1.5 py-0.5 text-sm font-semibold ${
                    w.matched
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/50 border border-dashed border-amber-400 text-amber-800 dark:text-amber-200 underline'
                  }`}
                >
                  {w.word}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
            &ldquo;{currentLine.text}&rdquo;
          </p>
        )}

        {spokenTranscript && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <b>Máy nghe được giọng bạn: </b>
            <span className="italic">&ldquo;{spokenTranscript}&rdquo;</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={playModelVoice}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm"
          >
            <Volume2 className="h-3.5 w-3.5" />
            1. Nghe giọng mẫu
          </button>

          {!isRecording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm"
            >
              <Mic className="h-3.5 w-3.5" />
              2. Bắt đầu thu âm nhại lại
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-rose-500 px-3.5 py-2 text-xs font-bold text-white animate-pulse"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Dừng thu âm
            </button>
          )}

          {recordedUrl && (
            <button
              type="button"
              onClick={() => {
                if (playbackRef.current) {
                  playbackRef.current.currentTime = 0;
                  void playbackRef.current.play().catch(() => {});
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              3. Nghe lại giọng mình
            </button>
          )}

          {(recordedUrl || spokenTranscript) && (
            <button
              type="button"
              onClick={() => {
                if (recordedUrl) URL.revokeObjectURL(recordedUrl);
                setRecordedUrl(null);
                setSpokenTranscript('');
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Prev / Next */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => goLine(safeIdx - 1)}
            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Câu trước
          </button>
          <button
            type="button"
            disabled={safeIdx >= activeLines.length - 1}
            onClick={() => goLine(safeIdx + 1)}
            className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            Câu tiếp <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {recordedUrl && (
        <audio
          ref={playbackRef}
          src={recordedUrl}
          controls
          playsInline
          preload="metadata"
          className="w-full h-10"
        />
      )}

      {!hasSpeechRec && (
        <div className="text-[11px] text-slate-500">
          Mẹo: Trình duyệt này vẫn thu âm &amp; phát lại giọng bạn bình thường; mở bằng Chrome/Edge sẽ bật thêm tính năng tự động chấm từng từ phát âm rõ!
        </div>
      )}

      {micError && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{micError}</span>
        </div>
      )}
    </div>
  );
};
