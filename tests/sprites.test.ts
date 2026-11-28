// Engineered by uncoalesced
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { PALETTE_HEX } from '../src/types/contracts';
import { ALL_SPRITE_FILES } from '../src/assets/spriteManifest';

const SPRITE_DIR = path.resolve(process.cwd(), 'public/assets/sprites');
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

const PALETTE_RGB: readonly [number, number, number][] = Object.values(PALETTE_HEX).map(hexToRgb);

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

interface DecodedPng {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  rgba: Buffer;
}

function decodePngRgba(filePath: string): DecodedPng {
  const buf = fs.readFileSync(filePath);
  expect(buf.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);

  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  expect(colorType).toBe(6);

  const idats: Buffer[] = [];
  let offset = 8;
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    if (type === 'IDAT') {
      idats.push(buf.subarray(offset + 8, offset + 8 + len));
    }
    offset += 12 + len;
  }

  const raw = zlib.inflateSync(Buffer.concat(idats));
  const bpp = 4;
  const stride = width * bpp;
  const rgba = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const v = raw[src + x];
      const a = x >= bpp ? rgba[dst + x - bpp] : 0;
      const b = y > 0 ? rgba[dst - stride + x] : 0;
      const c = x >= bpp && y > 0 ? rgba[dst - stride + x - bpp] : 0;
      let val = v;
      if (filter === 1) val = (v + a) & 0xff;
      else if (filter === 2) val = (v + b) & 0xff;
      else if (filter === 3) val = (v + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (v + paethPredictor(a, b, c)) & 0xff;
      rgba[dst + x] = val;
    }
  }

  return { width, height, bitDepth, colorType, rgba };
}

function minPaletteDistance(r: number, g: number, b: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (const [pr, pg, pb] of PALETTE_RGB) {
    const d = Math.hypot(r - pr, g - pg, b - pb);
    if (d < best) best = d;
  }
  return best;
}

describe('Namma Mart staged sprite asset anti-slop audit', () => {
  it('contains exactly the 14 canonical sprite PNGs with zero temp/redesign leftovers', () => {
    const actualFiles = fs.readdirSync(SPRITE_DIR).sort();
    const expectedFiles = [...ALL_SPRITE_FILES].sort();
    expect(actualFiles).toEqual(expectedFiles);

    for (const file of actualFiles) {
      expect(file).not.toMatch(/redesign|\.tmp$/i);
      const stat = fs.statSync(path.join(SPRITE_DIR, file));
      expect(stat.size).toBeGreaterThan(5_000);
      expect(stat.size).toBeLessThan(450_000);
    }
  });

  it('verifies 512x512 RGBA geometry, transparent corners, centered silhouettes, zero badge holes, and Traditional palette fidelity', () => {
    for (const file of ALL_SPRITE_FILES) {
      const { width, height, bitDepth, colorType, rgba } = decodePngRgba(
        path.join(SPRITE_DIR, file)
      );
      expect(width).toBe(512);
      expect(height).toBe(512);
      expect(bitDepth).toBe(8);
      expect(colorType).toBe(6);

      let visibleCount = 0;
      let solidCount = 0;
      let paletteMatchCount = 0;
      let cornerMaxAlpha = 0;
      let circleHoleCount = 0;
      let sumX = 0;
      let sumY = 0;

      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const i = (y * width + x) * 4;
          const r = rgba[i];
          const g = rgba[i + 1];
          const b = rgba[i + 2];
          const a = rgba[i + 3];

          if ((x < 8 || x >= width - 8) && (y < 8 || y >= height - 8)) {
            if (a > cornerMaxAlpha) cornerMaxAlpha = a;
          }

          if (a > 16) {
            visibleCount += 1;
            sumX += x;
            sumY += y;
          }

          if (file.startsWith('role_') && Math.hypot(x - 256, y - 256) < 215 && a < 240) {
            circleHoleCount += 1;
          }

          if (a >= 200) {
            solidCount += 1;
            if (minPaletteDistance(r, g, b) <= 42) {
              paletteMatchCount += 1;
            }
          }
        }
      }

      const coverage = visibleCount / (width * height);
      const centroidX = sumX / visibleCount;
      const centroidY = sumY / visibleCount;
      const paletteRatio = solidCount > 0 ? paletteMatchCount / solidCount : 0;

      expect(cornerMaxAlpha).toBe(0);
      expect(coverage).toBeGreaterThanOrEqual(0.18);
      expect(coverage).toBeLessThanOrEqual(0.78);
      expect(centroidX).toBeGreaterThanOrEqual(200);
      expect(centroidX).toBeLessThanOrEqual(312);
      expect(centroidY).toBeGreaterThanOrEqual(200);
      expect(centroidY).toBeLessThanOrEqual(312);

      if (file.startsWith('role_')) {
        expect(circleHoleCount).toBe(0);
        expect(paletteRatio).toBeGreaterThanOrEqual(0.98);
      }

      if (file.startsWith('prop_')) {
        expect(paletteRatio).toBeGreaterThanOrEqual(0.8);
      }
    }
  });
});
