// Engineered by uncoalesced
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SFX_DIR = path.resolve(process.cwd(), 'assets/sfx');
const EXPECTED_WAVS = [
  'sfx_alarm.wav',
  'sfx_cash.wav',
  'sfx_error.wav',
  'sfx_horn.wav',
  'sfx_scan.wav',
  'sfx_upi.wav',
];

describe('Namma Mart centralized asset layout audit', () => {
  it('stores favicon and self-hosted fonts under root assets/ with zero legacy public/assets or public/fonts', () => {
    const root = process.cwd();
    expect(fs.existsSync(path.join(root, 'assets/logo/favicon.svg'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'assets/fonts/JetBrainsMono-VF.ttf'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'assets/fonts/IBMPlexSans-VF.ttf'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'public/assets'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'public/fonts'))).toBe(false);
  });
});

describe('Namma Mart WAV sound effects audit', () => {
  it('contains exactly the 6 staged WAV sound files', () => {
    const files = fs.readdirSync(SFX_DIR).sort();
    expect(files).toEqual([...EXPECTED_WAVS].sort());
  });

  it('validates RIFF/WAVE 44.1kHz 16-bit PCM headers, duration bounds, and non-silent signal', () => {
    for (const file of EXPECTED_WAVS) {
      const buf = fs.readFileSync(path.join(SFX_DIR, file));
      expect(buf.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii')).toBe('WAVE');

      let offset = 12;
      let audioFormat = 0;
      let channels = 0;
      let sampleRate = 0;
      let bitsPerSample = 0;
      let dataOffset = -1;
      let dataSize = 0;

      while (offset + 8 <= buf.length) {
        const chunkId = buf.subarray(offset, offset + 4).toString('ascii');
        const chunkSize = buf.readUInt32LE(offset + 4);
        if (chunkId === 'fmt ') {
          audioFormat = buf.readUInt16LE(offset + 8);
          channels = buf.readUInt16LE(offset + 10);
          sampleRate = buf.readUInt32LE(offset + 12);
          bitsPerSample = buf.readUInt16LE(offset + 22);
        } else if (chunkId === 'data') {
          dataOffset = offset + 8;
          dataSize = chunkSize;
        }
        offset += 8 + chunkSize + (chunkSize % 2);
      }

      expect(audioFormat).toBe(1);
      expect(channels).toBeGreaterThanOrEqual(1);
      expect(sampleRate).toBe(44100);
      expect(bitsPerSample).toBe(16);
      expect(dataOffset).toBeGreaterThan(0);

      const bytesPerSample = (bitsPerSample / 8) * channels;
      const durationSec = dataSize / (sampleRate * bytesPerSample);
      expect(durationSec).toBeGreaterThanOrEqual(0.1);
      expect(durationSec).toBeLessThanOrEqual(2.0);

      let peak = 0;
      for (let i = dataOffset; i + 1 < dataOffset + dataSize; i += 2) {
        const sample = Math.abs(buf.readInt16LE(i));
        if (sample > peak) peak = sample;
      }
      expect(peak).toBeGreaterThan(4000);
    }
  });
});
