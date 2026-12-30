// 役割: 前髪の下のふちの線・毛先の並び（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { tagged } from './hairTags.mjs';

/**
 * 前髪の 下のふちの 毛先（枠の座標。絵を塗った画素で測る。まゆは 外す）:
 *   額（まん中 x 50 から 左右へ、ふちの高さが FRONT8_BROW を こえるまで）で、縦の線ごとに 目の高さから 上へ たどって はじめの髪 ＝ 下のふち。
 *   ふちの 山（毛先）と 谷（切れこみ）を、高さの差 FRONT8_STEP 以上で 交互に 取る。
 *   毛先 1 つ = { 深さ: 浅いほうの 谷から 先まで / はば: 深さの まん中での はば }
 *   残り = 谷の 上のはし（4 つ以上）を 2 次式に あてた 残り（谷が なめらかな 1 本の 線に 並ぶほど 0 に 近い）
 *   奥 = 下のふちが 毛先の紙でない（土台・下敷きの なめらかな 線が 見えている）縦の線の 割合
 */
export const [FRONT8_RES, FRONT8_BROW, FRONT8_STEP] = [8, 46.5, 0.5];
export const FRONT8_fit = (pts) => {
  const u = pts.map(([x, y]) => [(x - 50) / 20, y]);
  const a = [0, 1, 2].map((i) => [...[0, 1, 2].map((j) => u.reduce((s, [x]) => s + x ** (i + j), 0)), u.reduce((s, [x, y]) => s + y * x ** i, 0)]);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) {
    const m = a[k][i] / a[i][i];
    for (let j = i; j < 4; j++) a[k][j] -= m * a[i][j];
  }
  const c = a.map((r, i) => r[3] / r[i]);
  return Math.sqrt(u.reduce((s, [x, y]) => s + (y - c[0] - c[1] * x - c[2] * x * x) ** 2, 0) / (pts.length - 3));
};
export const FRONT8_hem = (art) => {
  const p = paint(art, FRONT8_RES);
  const [x0, x1] = [28 * FRONT8_RES, 72 * FRONT8_RES];
  const [hem, own] = [[], []];
  for (let x = x0; x <= x1; x++) {
    let y = 52 * FRONT8_RES;
    while (y > 0 && !p.keys[p.top[y * p.size + x]]?.startsWith('hairF')) y--;
    hem.push(y / FRONT8_RES);
    own.push(p.keys[p.top[y * p.size + x]] === 'hairFrontFree');
  }
  let [l, r] = [22 * FRONT8_RES, 22 * FRONT8_RES];
  while (l > 0 && hem[l - 1] < FRONT8_BROW) l--;
  while (r < hem.length - 1 && hem[r + 1] < FRONT8_BROW) r++;
  const turns = [];
  // dir = いま 向かっている 側（1: 先へ 下りる / -1: 谷へ 上がる / 0: まだ 決まらない）。low・high = 前の 折り返しから いちばん 下・上の 所
  let [dir, low, high] = [0, l, l];
  for (let i = l + 1; i <= r; i++) {
    if (hem[i] > hem[low]) low = i;
    if (hem[i] < hem[high]) high = i;
    if (dir >= 0 && hem[low] - hem[i] >= FRONT8_STEP) { if (low > l) turns.push([1, low]); [dir, high, low] = [-1, i, i]; }
    else if (dir <= 0 && hem[i] - hem[high] >= FRONT8_STEP) { turns.push([-1, high]); [dir, low, high] = [1, i, i]; }
  }
  const teeth = [];
  for (let k = 1; k < turns.length - 1; k++) {
    if (turns[k][0] !== 1) continue;
    const [a, t, b] = [turns[k - 1][1], turns[k][1], turns[k + 1][1]];
    const depth = hem[t] - Math.max(hem[a], hem[b]);
    let [u, v] = [t, t];
    while (u > a && hem[u - 1] >= hem[t] - depth / 2) u--;
    while (v < b && hem[v + 1] >= hem[t] - depth / 2) v++;
    teeth.push({ x: 28 + t / FRONT8_RES, depth, wide: (v - u + 1) / FRONT8_RES });
  }
  const dips = turns.filter(([d]) => d < 0).map(([, i]) => [28 + i / FRONT8_RES, hem[i]]);
  return { teeth, line: dips.length > 3 ? FRONT8_fit(dips) : Infinity, behind: own.slice(l, r + 1).filter((v) => !v).length / (r - l + 1) };
};
/** 毛先で 下のふちを 作る 前髪（みじかい・シースルー・ギザギザ・ベリーショート・顔まわり・ツイストパーマ） */
export const FRONT8_TUFTED = tagged('front', 'tufted');
export const FRONT8_art = (front, more = {}) => faceArt({ ...BASE, front, back: 0, brow: 0, ...more });
