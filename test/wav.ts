// Sounds to store.

const sampleRate = 24_000;

/**
 * A tone of this many seconds and hertz as the app stores audio: a WAV file with one channel of 16-bit
 * samples.
 */
export function wav(seconds: number, pitch = 440): Buffer {
  const samples = Int16Array.from({ length: Math.round(seconds * sampleRate) }, (_, index) =>
    Math.round(8_000 * Math.sin((2 * Math.PI * pitch * index) / sampleRate)),
  );
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + samples.byteLength, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16); // The length of the format, up to "data".
  header.writeUInt16LE(1, 20); // Uncompressed.
  header.writeUInt16LE(1, 22); // One channel.
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // Bytes per second.
  header.writeUInt16LE(2, 32); // Bytes per sample.
  header.writeUInt16LE(16, 34); // Bits per sample.
  header.write("data", 36);
  header.writeUInt32LE(samples.byteLength, 40);
  return Buffer.concat([header, Buffer.from(samples.buffer)]);
}
