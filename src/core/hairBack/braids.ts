/**
 * 役割: 編む髪型（三つ編み・編みおろし）
 * 入出力: BRAIDS … 髪型の番号 → 紙を作る関数（style.ts の Styles）。座標は髪の座標
 */
import { blob, flip, soft, sym, type Pt, type Shape } from '../geom.ts';
import { FORK_2, lock, locks, NAPE, tie, ties } from './strands.ts';
import type { Styles } from './style.ts';

/**
 * 三つ編み: しずく形の目を、左右から交互にまん中へななめに重ねる（上の目が手前）。丸を並べない（数珠に見える）。
 *   from → to = 編みはじめ・編みおわりの点 / n = 目の数 / w0・w1 = 編みはじめ・編みおわりの太さの半分
 */
function braid(from: readonly [number, number], to: readonly [number, number], n: number, w0: number, w1: number, c: string, alt: string): Shape[] {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(dx, dy);
  const [tx, ty] = [dx / len, dy / len];
  const pitch = len / n;
  const out: Shape[] = [];
  for (let k = 0; k < n; k++) {
    const s = k % 2 ? 1 : -1;
    const w = w0 + ((w1 - w0) * k) / Math.max(1, n - 1);
    const [cx, cy] = [from[0] + tx * pitch * (k + 0.5), from[1] + ty * pitch * (k + 0.5)];
    const at = (u: number, v: number, corner?: 1): Pt => {
      const [px, py] = [cx + tx * u * pitch - ty * v * s * w, cy + ty * u * pitch + tx * v * s * w];
      return corner ? [px, py, 1] : [px, py];
    };
    out.push(soft(blob([at(-1.25, 0.34), at(-0.95, 0.88), at(-0.25, 1.05), at(0.42, 0.82), at(1, 0.24), at(1.4, -0.4), at(0.95, -0.66), at(0.1, -0.56), at(-0.75, -0.2)]), s > 0 ? alt : c, 0.5));
  }
  return out.reverse();
}

/** 編む髪型: 三つ編み・編みおろし */
export const BRAIDS: Styles = {
  // 三つ編み: うなじで左右に分け、首の横から肩の前へ編む。先はゴムでとめる（毛先は枠の中で終わる）
  14: ({ c, deep, alt, band }) => ({
    behind: [soft(sym(NAPE), deep)],
    over: [],
    shoulder: [
      ...locks([[66, 58, 3.2], [67.2, 65, 3.8], [67, 72, 3.6]], c),
      ...locks([[71.2, 82, 1.5], [71.6, 84.4, 2.4], [71.8, 86.8, 2.4]], c, FORK_2),
      ...braid([66.2, 66.6], [71.2, 82.2], 5, 4.9, 3.7, c, alt).map((s): Shape => (s.k === 'p' ? { ...s, d: `${s.d} ${flip(s.d)}` } : s)),
      ...ties(71.2, 82.4, 1.9, -10, band),
    ],
  }),
  // 編みおろし: うしろの髪を全部集めて、うなじから太めにゆるく編み、片方の肩の前へ下ろす（毛先は枠の中で終わる）
  31: ({ c, deep, alt, band }) => ({
    behind: [soft(sym(NAPE), deep)],
    over: [],
    shoulder: [
      soft(lock([[63, 58, 3], [65.4, 64, 4.4], [65.8, 71, 4.6]]), c),
      soft(lock([[72.2, 82, 1.8], [72.8, 84.4, 2.8], [72.8, 86.6, 2.8]], FORK_2), c),
      ...braid([65.8, 65.6], [72.2, 82.4], 5, 5.6, 4.2, c, alt),
      tie(72.2, 82.6, 2.3, -14, band),
    ],
  }),
};
