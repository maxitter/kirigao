/**
 * 役割: 見本の顔24人（純粋なデータ）。
 * 入出力: PRESET_COUNT / presetFace(n) → Face（n は 0〜23）
 */
import { PARTS } from './parts.ts';
import { whole, type Face } from './code.ts';

const ADJUST = ['browY', 'browTilt', 'eyeY', 'eyeGap', 'eyeSize', 'eyeTilt', 'noseY', 'noseSize', 'mouthY', 'mouthSize'];
const base = (): Face => Object.fromEntries(PARTS.map(([part]) => [part, ADJUST.includes(part) ? 3 : 0])) as Face;
const f = (o: Partial<Face>): Face => ({ ...base(), brow: 1, nose: 1, ...o });

const PRESETS: readonly Face[] = [
  f({ skin: 2, front: 2, back: 0, hat: 1, hatColor: 6, mouth: 2, bg: 0, wear: 0, wearColor: 0 }),
  f({ skin: 1, front: 5, back: 7, eye: 5, mouth: 0, bg: 1, wear: 8, wearColor: 2 }),
  f({ skin: 3, front: 14, back: 0, mouth: 10, bg: 3, brow: 5, wear: 7, wearColor: 1 }),
  f({ skin: 1, front: 24, back: 10, eye: 7, mouth: 1, bg: 4, wear: 9, wearColor: 2 }),
  f({ skin: 2, front: 10, back: 0, mouth: 4, bg: 6, glasses: 1, wear: 4, wearColor: 2 }),
  f({ skin: 1, front: 3, back: 15, mouth: 0, bg: 7, wear: 0, wearColor: 9 }),
  f({ skin: 3, front: 2, back: 0, eye: 5, mouth: 2, bg: 2, hairColor: 1, wear: 5, wearColor: 3 }),
  f({ skin: 2, front: 3, back: 3, mouth: 1, bg: 0, wear: 6, wearColor: 4 }),
  f({ skin: 2, front: 11, back: 0, eye: 1, mouth: 0, bg: 5, wear: 2, wearColor: 2 }),
  f({ skin: 1, front: 8, back: 7, mouth: 4, bg: 3, glasses: 2, wear: 3, wearColor: 0 }),
  f({ skin: 4, front: 13, back: 0, eye: 5, mouth: 10, bg: 6, hairColor: 2, wear: 10, wearColor: 12 }),
  f({ skin: 1, front: 21, back: 12, eye: 8, mouth: 0, bg: 1, wear: 8, wearColor: 2 }),
  f({ skin: 2, front: 6, back: 0, eye: 0, mouth: 1, bg: 9, wear: 9, wearColor: 2 }),
  f({ skin: 2, front: 5, back: 16, eye: 5, mouth: 2, bg: 6, wear: 0, wearColor: 7 }),
  f({ skin: 3, front: 2, back: 1, mouth: 0, bg: 4, glasses: 3, wear: 1, wearColor: 3 }),
  f({ skin: 1, front: 12, back: 4, eye: 9, mouth: 1, bg: 7, hairColor: 2, wear: 12, wearColor: 4 }),
  f({ skin: 3, front: 15, back: 0, mouth: 4, bg: 8, brow: 5, beard: 1, wear: 11, wearColor: 3 }),
  f({ skin: 1, front: 9, back: 6, mouth: 0, bg: 0, hairColor: 1, wear: 6, wearColor: 0 }),
  f({ skin: 5, front: 18, back: 19, mouth: 4, bg: 3, glasses: 1, wear: 5, wearColor: 10 }),
  f({ skin: 2, front: 22, back: 11, mouth: 1, bg: 2, hairColor: 1, wear: 3, wearColor: 13 }),
  f({ skin: 4, front: 1, back: 0, mouth: 10, bg: 5, brow: 5, wear: 14, wearColor: 0 }),
  f({ skin: 1, front: 3, back: 13, mouth: 4, bg: 12, glasses: 1, wear: 8, wearColor: 2 }),
  f({ skin: 2, front: 16, back: 0, mouth: 0, bg: 9, brow: 2, line: 1, hairColor: 8, wear: 11, wearColor: 2 }),
  f({ skin: 2, front: 24, back: 2, mouth: 0, bg: 10, glasses: 5, wear: 16, wearColor: 4 }),
];

/** One of the sample faces, `0` to `PRESET_COUNT - 1`. */
export const presetFace = (i: number): Face => ({ ...PRESETS[whole('preset', i, PRESETS.length)] });
/** How many sample faces there are. */
export const PRESET_COUNT = PRESETS.length;
