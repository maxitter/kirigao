// 役割: 顔のパーツの「形の決まり」のテストで使う、画素に塗って測る道具（色・かたまり・ふち・角・明るさ）。
// 入出力: 図形（{ k, d, f, s, … } の列）→ 画素の色・数値。部品の座標は -10〜10（P_BOX）、枠の座標は 0〜100（RES）。
import { raster } from '../../../src/audit/auditPaint.ts';
import { countOf } from '../../../src/core/code.ts';
import { pathPoints } from '../../../src/core/geom.ts';

export const RES = 4;
export const SIZE = 100 * RES;
export const every = (part) => Array.from({ length: countOf(part) }, (_, i) => i);
export const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const colorGap = (a, b) => Math.hypot(...rgbOf(a).map((v, i) => v - rgbOf(b)[i]));
export const flipX = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${100 - Number(x)} ${y}`);
export const lumaOf = (c) => [1, 3, 5].reduce((sum, i, k) => sum + parseInt(c.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0);

/** 部品を そのままの座標（中心 0, 0）で塗る格子: 1単位 16 画素・左上 (-10, -10)・一辺 20 */
export const P_RES = 16;
export const P_BOX = { x: -10, y: -10, span: 20 };
export const P_SIZE = P_BOX.span * P_RES;

/** 画素ごとに、いちばん上に見えている色（塗り → 線 の順に重ねる）。無い所は null */
export function colorsOf(shapes) {
  const top = new Array(P_SIZE * P_SIZE).fill(null);
  for (const sh of shapes) {
    for (const [color, part] of [[sh.f, { ...sh, s: undefined }], [sh.s, { ...sh, f: undefined }]]) {
      if (!color || color === 'none') continue;
      raster([part], undefined, P_RES, P_BOX).forEach((v, q) => { if (v) top[q] = color; });
    }
  }
  return top;
}

/** ふれ合う画素のかたまり（8方向）。大きい順の、画素の番号の列 */
export function lumps(on) {
  const seen = new Uint8Array(on.length);
  const out = [];
  for (let s = 0; s < on.length; s++) {
    if (!on[s] || seen[s]) continue;
    const list = [s];
    seen[s] = 1;
    for (let k = 0; k < list.length; k++) {
      const [x, y] = [list[k] % P_SIZE, Math.floor(list[k] / P_SIZE)];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const [nx, ny] = [x + dx, y + dy];
        const q = ny * P_SIZE + nx;
        if (nx < 0 || ny < 0 || nx >= P_SIZE || ny >= P_SIZE || !on[q] || seen[q]) continue;
        seen[q] = 1;
        list.push(q);
      }
    }
    out.push(list);
  }
  return out.sort((a, b) => b.length - a.length);
}

/** 中心から 72 方向に見て、いちばん外の色が color の方向の割合 */
export function ringOf(top, color) {
  let n = 0;
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    let last = null;
    for (let r = 0; r < 9.5; r += 1 / P_RES / 2) last = top[Math.floor((10 + r * Math.sin(a)) * P_RES) * P_SIZE + Math.floor((10 + r * Math.cos(a)) * P_RES)] ?? last;
    if (last === color) n++;
  }
  return n / 72;
}

/** 列ごとの、色のある いちばん上・いちばん下（部品の座標） */
export function edges(top) {
  const cols = [];
  for (let x = 0; x < P_SIZE; x++) {
    let [hi, lo] = [-1, -1];
    for (let y = 0; y < P_SIZE; y++) if (top[y * P_SIZE + x] !== null) { if (hi < 0) hi = y; lo = y; }
    if (hi >= 0) cols.push([(x + 0.5) / P_RES - 10, hi / P_RES - 10, (lo + 1) / P_RES - 10]);
  }
  return cols;
}

/** 塗られている画素の 広さ（部品の座標） */
export const partArea = (shapes, ok = (c) => c !== null) => colorsOf(shapes).filter(ok).length / P_RES ** 2;

/** 紙のふちを たどった点の列（1つ目の部分パス）で、内へ くぼむ角・外へ とがる角の、いちばん きつい曲がり（度）。from より 外（x）だけを見る */
export const FINE = 0.12;

export function corners(d, ok = () => true) {
  const raw = pathPoints(d, 80)[0];
  const pts = raw.filter((p, i) => !i || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 1e-6);
  const area = pts.reduce((sum, [x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; return sum + x * b - a * y; }, 0);
  /** 点 i から、ふちを 前後へ FINE だけ たどった点 */
  const walk = (i, dir) => { let [k, left] = [i, FINE]; for (;;) { const n = (k + dir + pts.length) % pts.length; const s = Math.hypot(pts[n][0] - pts[k][0], pts[n][1] - pts[k][1]); if (s >= left) return [0, 1].map((c) => pts[k][c] + ((pts[n][c] - pts[k][c]) * left) / s); left -= s; k = n; } };
  let [dent, tip] = [0, 0];
  pts.forEach((p, i) => {
    if (!ok(p)) return;
    const [a, b] = [walk(i, -1), walk(i, 1)];
    const turn = Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])) * (180 / Math.PI) * Math.sign(area);
    dent = Math.max(dent, -turn);
    tip = Math.max(tip, turn);
  });
  return { dent, tip };
}
