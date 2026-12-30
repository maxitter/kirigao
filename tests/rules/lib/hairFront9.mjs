// 役割: 前髪の毛先・切れこみ・タイルでのちがい（FRONT9）（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { RES } from './hairBase.mjs';

export const FRONT9_RES = 8;
export const FRONT9_art = (front, more = {}) => faceArt({ ...BASE, front, back: 0, brow: 0, ...more });
export const FRONT9_isHair = (key) => (key ?? '').startsWith('hair');
/** 絵の 前髪の毛先の層に、図形を 足す・その層を 図形だけに する（反例の小道具。髪の座標） */
export const FRONT9_free = (art, to) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes: to(g.shapes) } : g)) });
export const FRONT9_paper = (d) => ({ k: 'p', d, f: '#333333' });
/** 前髪の 下のふちの 高さ（枠の座標。縦の線ごとに、目の下の 高さ 52 から 上へ たどって はじめの 前髪） */
export const FRONT9_hem = (art) => {
  const p = paint(art, FRONT9_RES);
  return Array.from({ length: p.size }, (_, x) => {
    let y = 52 * FRONT9_RES;
    while (y > 0 && !(p.keys[p.top[y * p.size + x]] ?? '').startsWith('hairF')) y--;
    return y / FRONT9_RES;
  });
};
/** 額の 毛先: { x, y, left・right = 左右の 切れこみまでの はば, up・down = 左・右の 切れこみの 深さ }。はしの 横の髪は 毛先に 数えない */
export const FRONT9_tips = (art) => {
  const h = FRONT9_hem(art);
  const [from, to] = [28 * FRONT9_RES, 72 * FRONT9_RES];
  const ends = [];
  let [dir, low, high] = [0, from, from];
  for (let i = from; i <= to; i++) {
    if (h[i] > h[low]) low = i;
    if (h[i] < h[high]) high = i;
    if (dir >= 0 && h[low] - h[i] >= 0.5) { ends.push([1, low]); [dir, high, low] = [-1, i, i]; }
    else if (dir <= 0 && h[i] - h[high] >= 0.5) { ends.push([-1, high]); [dir, low, high] = [1, i, i]; }
  }
  return ends.flatMap(([d, x], i) => {
    const [a, b] = [ends[i - 1], ends[i + 1]];
    return d < 0 || !a || !b ? [] : [{ x: x / FRONT9_RES, y: h[x], left: (x - a[1]) / FRONT9_RES, right: (b[1] - x) / FRONT9_RES, up: h[x] - h[a[1]], down: h[x] - h[b[1]] }];
  });
};
/** 2 枚の絵で、髪か どうかが ちがう 面積（枠の座標の平方。[x0, y0, x1, y1] の中） */
export const FRONT9_apart = (a, b, [x0, y0, x1, y1]) => {
  const [p, q] = [a, b].map((art) => paint(art, RES));
  let n = 0;
  for (let y = y0 * RES; y < y1 * RES; y++) for (let x = x0 * RES; x < x1 * RES; x++) {
    const i = y * p.size + x;
    if (FRONT9_isHair(p.keys[p.top[i]]) !== FRONT9_isHair(q.keys[q.top[i]])) n++;
  }
  return n / RES ** 2;
};
export const FRONT9_say = (v) => JSON.stringify(v);
/** 直す前の シースルー: とがった 三角の束が 下 1/3 だけで 分かれる（髪の座標） */
export const FRONT9_OLD_SHEER = 'M26 14 L25 52 L30 38 L36 46 L37 39.4 L43 47.4 L46 32.2 L52 45.6 L53.4 38.2 L59.8 47.2 L63 33.6 L68 45.2 L71 38 L75 52 L74 14 Z';
