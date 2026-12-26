/**
 * Safe Audio Segment Extractor (SPEC #4 compliant):
 * NEVER uses raw `blob.slice()` on MP3/VBR files (which corrupts frame headers).
 * Instead, decodes via Web Audio API and encodes the selected [startSec, endSec]
 * segment into a compact 16kHz mono 16-bit PCM WAV (~32 KB/sec) suitable for
 * Gemini 2.5 Flash Multimodal transcription.
 */

function writeAscii(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function encodeMonoPcm16Wav(samples: Float32Array, sampleRate: number): Uint8Array {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function sliceAudioBlobToWavBase64(
  audioBlob: Blob,
  startSec: number,
  endSec: number,
  maxDurationSec = 120
): Promise<{ base64Wav: string; durationSec: number }> {
  const safeStart = Math.max(0, startSec);
  const requestedDur = Math.max(1, endSec - safeStart);
  if (requestedDur > maxDurationSec) {
    throw new Error(
      `Đoạn audio chọn quá dài (${Math.round(requestedDur)}s). Hãy chọn đoạn tối đa ${maxDurationSec} giây (VD: 1 hội thoại Part 3 hoặc 1 bài nói Part 4) để AI bóc transcript nhanh và chính xác.`
    );
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Trình duyệt không hỗ trợ Web Audio API để giải mã audio.');
  }

  const arrayBuffer = await audioBlob.arrayBuffer();
  const decodeCtx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    await decodeCtx.close().catch(() => {});
  }

  const clampedStart = Math.min(safeStart, Math.max(0, decoded.duration - 0.5));
  const clampedEnd = Math.min(decoded.duration, Math.max(clampedStart + 0.5, endSec));
  const actualDuration = clampedEnd - clampedStart;

  const targetSampleRate = 16000;
  const frameCount = Math.max(1, Math.ceil(actualDuration * targetSampleRate));
  const offlineCtx = new OfflineAudioContext(1, frameCount, targetSampleRate);

  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0, clampedStart, actualDuration);

  const rendered = await offlineCtx.startRendering();
  const monoData = rendered.getChannelData(0);
  const wavBytes = encodeMonoPcm16Wav(monoData, targetSampleRate);

  return {
    base64Wav: uint8ToBase64(wavBytes),
    durationSec: Math.round(actualDuration * 10) / 10,
  };
}
