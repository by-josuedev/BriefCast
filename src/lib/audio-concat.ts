/**
 * Concatenate MP3 buffers produced with compatible encoding.
 * ElevenLabs MP3 frames concatenate cleanly for playback in modern browsers.
 */
export function concatMp3(chunks: Buffer[]): Buffer {
  const valid = chunks.filter((c) => c && c.byteLength > 0);
  if (!valid.length) {
    throw new Error("No hay audio para combinar.");
  }
  return Buffer.concat(valid);
}

export function bufferToDataUrl(buffer: Buffer, mime = "audio/mpeg"): string {
  return `data:${mime};base64,${buffer.toString("base64")}`;
}
