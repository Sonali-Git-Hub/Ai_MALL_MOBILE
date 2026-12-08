const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Encodes a Uint8Array into a standard base64 string without relying on Node Buffer.
 */
export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < len;
    const hasB2 = i + 2 < len;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_CHARS[(triplet >> 18) & 0x3f];
    out += BASE64_CHARS[(triplet >> 12) & 0x3f];
    out += hasB1 ? BASE64_CHARS[(triplet >> 6) & 0x3f] : '=';
    out += hasB2 ? BASE64_CHARS[triplet & 0x3f] : '=';
  }
  return out;
}

function toInt16View(pcmData: ArrayBufferLike | Uint8Array): Int16Array {
  if (pcmData instanceof Uint8Array) {
    return new Int16Array(
      pcmData.buffer,
      pcmData.byteOffset,
      Math.floor(pcmData.byteLength / 2)
    );
  }
  return new Int16Array(pcmData, 0, Math.floor(pcmData.byteLength / 2));
}

function getPeakAmplitude(pcmData: ArrayBufferLike | Uint8Array): number {
  const view = toInt16View(pcmData);
  let peak = 0;
  for (let i = 0; i < view.length; i += 4) {
    const abs = view[i] < 0 ? -view[i] : view[i];
    if (abs > peak) peak = abs;
  }
  return peak;
}

/**
 * Computes a normalized voice amplitude level in [0, 1] from int16 PCM data.
 */
export function getSpeechNormalizedLevel(
  pcmData: ArrayBufferLike | Uint8Array
): number {
  const peak = getPeakAmplitude(pcmData);
  return Math.min(1, Math.max(0, (peak - 250) / 8000));
}

/**
 * Returns true when an int16 PCM buffer contains signal above background noise.
 */
export function hasSpeechEnergy(
  pcmData: ArrayBufferLike | Uint8Array,
  peakThreshold = 700
): boolean {
  return getPeakAmplitude(pcmData) >= peakThreshold;
}

function writeAscii(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Wraps raw little-endian int16 PCM chunks in a 44-byte WAV header and returns a base64 data URI.
 */
export function pcmInt16ToWavDataUri(
  chunks: Uint8Array[],
  sampleRate: number,
  channels: number
): string {
  let totalDataBytes = 0;
  for (const chunk of chunks) {
    totalDataBytes += chunk.byteLength;
  }

  const headerSize = 44;
  const wavBytes = new Uint8Array(headerSize + totalDataBytes);
  const view = new DataView(wavBytes.buffer);
  const safeChannels = channels > 0 ? channels : 1;
  const safeRate = sampleRate > 0 ? sampleRate : 16000;
  const bitsPerSample = 16;
  const blockAlign = safeChannels * (bitsPerSample / 8);
  const byteRate = safeRate * blockAlign;

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + totalDataBytes, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, safeChannels, true);
  view.setUint32(24, safeRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, totalDataBytes, true);

  let offset = headerSize;
  for (const chunk of chunks) {
    wavBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return `data:audio/wav;base64,${uint8ArrayToBase64(wavBytes)}`;
}

