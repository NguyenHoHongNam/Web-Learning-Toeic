import type { AccentType, AudioScriptLine } from '../types/toeic';

const ACCENT_LANG_MAP: Record<AccentType, string> = {
  US: 'en-US',
  UK: 'en-GB',
  AU: 'en-AU',
  CA: 'en-CA',
};

const ACCENT_ROTATION: AccentType[] = ['US', 'UK', 'AU', 'CA'];

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

// Pre-warm voices list on iOS Safari (which loads voices asynchronously after first access)
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  if ('onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }
}

export function getAvailableEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  const all = window.speechSynthesis.getVoices();
  return all.filter((v) => v.lang.toLowerCase().startsWith('en'));
}

export function selectVoiceForLine(
  line: AudioScriptLine,
  fallbackIndex = 0
): SpeechSynthesisVoice | null {
  const voices = getAvailableEnglishVoices();
  if (voices.length === 0) return null;

  const targetAccent = line.accent ?? ACCENT_ROTATION[fallbackIndex % ACCENT_ROTATION.length];
  const targetLang = ACCENT_LANG_MAP[targetAccent].toLowerCase();

  const femaleHints = ['female', 'zira', 'samantha', 'karen', 'victoria', 'susan', 'hazel', 'aria', 'jenny', 'libby', 'sonia', 'natasha', 'clara'];
  const maleHints = ['male', 'david', 'mark', 'daniel', 'george', 'alex', 'guy', 'ryan', 'william', 'liam', 'james'];
  const genderHints = line.gender === 'female' ? femaleHints : maleHints;

  const matchesGender = (v: SpeechSynthesisVoice) => {
    const name = v.name.toLowerCase();
    return genderHints.some((h) => name.includes(h));
  };

  // 1. Exact locale + gender match
  const exactBoth = voices.find(
    (v) => v.lang.toLowerCase() === targetLang && matchesGender(v)
  );
  if (exactBoth) return exactBoth;

  // 2. Exact locale match
  const exactLocale = voices.find((v) => v.lang.toLowerCase() === targetLang);
  if (exactLocale) return exactLocale;

  // 3. Any English voice with gender match
  const anyGender = voices.find(matchesGender);
  if (anyGender) return anyGender;

  // 4. Graceful fallback to any available English voice
  return voices[fallbackIndex % voices.length] ?? voices[0];
}

export function stopTts(): void {
  if (!isTtsSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakSingleText(
  text: string,
  options?: { rate?: number; accent?: AccentType; gender?: 'male' | 'female' }
): void {
  if (!isTtsSupported()) return;
  const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
  if (wasSpeaking) {
    window.speechSynthesis.cancel();
  }
  const utter = new SpeechSynthesisUtterance(text);
  const voice = selectVoiceForLine({
    id: 'single',
    speaker: 'Speaker',
    gender: options?.gender ?? 'female',
    accent: options?.accent ?? 'US',
    text,
  });
  if (voice) {
    utter.voice = voice;
    utter.lang = voice.lang;
  } else {
    utter.lang = 'en-US';
  }
  utter.rate = options?.rate ?? 1.0;
  // On iOS Safari, calling speak() immediately without cancel when idle keeps gesture activation intact
  window.speechSynthesis.speak(utter);
}

export interface ScriptPlayerCallbacks {
  onLineStart?: (lineIndex: number) => void;
  onComplete?: () => void;
  onError?: (err: string) => void;
}

export interface ScriptPlayRangeOptions {
  endIndex?: number;
  loop?: boolean;
}

/**
 * Plays an array of AudioScriptLine sequentially from startIndex (optionally up to endIndex,
 * with optional A-B line-index looping). Never uses byte/second seeking on TTS.
 */
export function playAudioScript(
  lines: AudioScriptLine[],
  startIndex: number,
  rate: number,
  callbacks: ScriptPlayerCallbacks,
  rangeOptions?: ScriptPlayRangeOptions
): () => void {
  if (!isTtsSupported()) {
    callbacks.onError?.('Trình duyệt hiện tại không hỗ trợ Web Speech API (TTS).');
    return () => {};
  }
  if (lines.length === 0) {
    callbacks.onComplete?.();
    return () => {};
  }

  let cancelled = false;
  window.speechSynthesis.cancel();

  const safeStart = Math.max(0, Math.min(startIndex, lines.length - 1));
  const safeEnd =
    rangeOptions?.endIndex !== undefined
      ? Math.max(safeStart, Math.min(rangeOptions.endIndex, lines.length - 1))
      : lines.length - 1;
  const shouldLoop = Boolean(rangeOptions?.loop);

  const speakAt = (idx: number) => {
    if (cancelled) return;
    if (idx > safeEnd) {
      if (shouldLoop) {
        speakAt(safeStart);
        return;
      }
      callbacks.onComplete?.();
      return;
    }

    const line = lines[idx];
    callbacks.onLineStart?.(idx);

    const utter = new SpeechSynthesisUtterance(line.text);
    const voice = selectVoiceForLine(line, idx);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = ACCENT_LANG_MAP[line.accent ?? 'US'];
    }
    utter.rate = Math.max(0.6, Math.min(1.5, rate));

    utter.onend = () => {
      if (!cancelled) {
        speakAt(idx + 1);
      }
    };
    utter.onerror = (ev) => {
      if (!cancelled && ev.error !== 'interrupted' && ev.error !== 'canceled') {
        callbacks.onError?.(`Lỗi TTS: ${ev.error}`);
      }
    };

    window.speechSynthesis.speak(utter);
  };

  speakAt(safeStart);

  return () => {
    cancelled = true;
    window.speechSynthesis.cancel();
  };
}
