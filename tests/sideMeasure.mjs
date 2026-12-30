// 役割: tests/pattern-side.test.mjs の測り方（つなぎの紙と、髪・顔・耳の境目を、絵から測る）
// 入出力: どれも art（faceArt の戻り値）→ 数。長さは枠の座標
//   peek … 髪・顔・耳に囲まれてのぞく背景の面積（前髪A）/ slit … 髪 → 肌 → 髪とならぶ、肌のくさびの長さ（前髪N）
//   pinch(art, from) … 内のふちが、下へ行くほど内へ入る幅（前髪Q・W）/ turn … 肌の輪郭の折れ（度。前髪X）/ waist … 目の横のくびれ（前髪AF）/ open … 外への開き（つなぎ①）/ bulge … こめかみの下のふくらみ（つなぎ②）
//   sideAt(shapes, y, way) … 髪の座標の高さ y での、右の紙のふち（way 1 = 外・-1 = 内）
import { paint, raster } from '../src/audit/auditPaint.ts';
import { pathPoints } from '../src/core/geom.ts';

const SKIN = ['head', 'cheek', 'eyeR', 'eyeL', 'browR', 'browL', 'nose', 'mouth'];
const RES = 4;
/** 右のほおを細かく見る範囲 */
const CHEEK = { x: 58, y: 36, span: 34 };
const FINE = 32;

export const peek = (art) => {
  const { size: N, top } = paint(art, RES);
  const seen = new Uint8Array(N * N);
  const sweep = (from) => {
    const stack = [from];
    seen[from] = 1;
    let n = 0;
    while (stack.length) {
      const i = stack.pop();
      n++;
      const x = i % N;
      for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) {
        if (j < 0 || j >= N * N || seen[j] || top[j] >= 0) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    return n;
  };
  for (let k = 0; k < N; k++) for (const i of [k, (N - 1) * N + k, k * N, k * N + N - 1]) if (!seen[i] && top[i] < 0) sweep(i);
  let most = 0;
  for (let i = 0; i < N * N; i++) if (!seen[i] && top[i] < 0) most = Math.max(most, sweep(i));
  return most / RES ** 2;
};

const SLIT = { top: 45, bottom: 72, near: 16 };
export const slit = (art) => {
  const p = paint(art, RES);
  const hair = p.keys.map((key) => key.startsWith('hair'));
  const head = p.keys.indexOf('head');
  const rows = [0, 0];
  for (let y = SLIT.top * RES; y < SLIT.bottom * RES; y++) for (const side of [0, 1]) {
    const at = (k) => p.top[y * p.size + (side ? p.size - 1 - k : k)];
    const end = (50 - SLIT.near) * RES;
    let k = 0;
    while (k < end && !hair[at(k)]) k++;
    while (k < end && hair[at(k)]) k++;
    const from = k;
    while (k < end && at(k) === head) k++;
    if (k < end && k > from && hair[at(k)]) rows[side]++;
  }
  return Math.max(...rows) / RES;
};

/** 肌のふち（まん中からのはば）を、行ごとに [右, 左] */
const skinLine = (inside, size, res, [from, to], start) => [false, true].map((left) => Array.from({ length: Math.round((to - from) * res) + 1 }, (_, k) => {
  const row = (Math.round(from * res) + k) * size;
  let x = start * res;
  while (x < size && inside(row + (left ? size - 1 - x : x))) x++;
  return x / res - 50;
}));
const bareOf = (art) => [{ k: 'p', d: art.head, f: '#000' }];
export const pinch = (art, from = 43) => {
  const p = paint(art, RES);
  const m = raster(bareOf(art), art.headT, RES);
  const skin = skinLine((q) => SKIN.includes(p.keys[p.top[q]]), p.size, RES, [from, 54], 58);
  const bare = skinLine((q) => m[q] === 1, p.size, RES, [from, 54], 58);
  let most = 0;
  skin.forEach((xs, side) => xs.forEach((a, i) => { for (let j = i + 1; j < xs.length; j++) most = Math.max(most, a - xs[j] - Math.max(0, bare[side][i] - bare[side][j])); }));
  return most;
};
const WAIST = { res: 12, rows: [38, 57] };
export const waist = (art) => {
  const p = paint(art, WAIST.res);
  let most = 0;
  for (const xs of skinLine((q) => SKIN.includes(p.keys[p.top[q]]), p.size, WAIST.res, WAIST.rows, 62))
    for (let a = 0; a < xs.length; a += 6) for (let b = a + 24; b < xs.length; b += 6) for (let k = a; k <= b; k += 3) most = Math.max(most, xs[a] + ((xs[b] - xs[a]) * (k - a)) / (b - a) - xs[k]);
  return most;
};

/** 折れ線（行ごとの x）の、行 a〜b を直線で近似した傾き（下へ 1 で外へいくつ） */
const slope = (xs, a, b) => {
  let [n, sy, sx, syy, sxy] = [0, 0, 0, 0, 0];
  for (let k = a; k <= b; k++) { n++; sy += k; sx += xs[k]; syy += k * k; sxy += k * xs[k]; }
  return (n * sxy - sy * sx) / (n * syy - sy * sy);
};
const fineEdge = (isIn) => Array.from({ length: CHEEK.span * FINE }, (_, y) => {
  let x = 0;
  while (x < CHEEK.span * FINE && isIn(y * CHEEK.span * FINE + x)) x++;
  return x;
});
const cheekSkin = (art) => {
  const p = paint(art, FINE, CHEEK);
  return fineEdge((q) => SKIN.includes(p.keys[p.top[q]]));
};
const row = (y) => Math.round((y - CHEEK.y) * FINE);
/** 2つの線（肌・顔だけ）の、高さ rows の間での、いちばん大きな折れ（度）。顔そのものの折れは引く */
export const worstTurn = (skin, bare, s, from, to) => {
  const angle = (xs, k) => ((Math.atan(slope(xs, k - s, k)) - Math.atan(slope(xs, k, k + s))) * 180) / Math.PI;
  let worst = 0;
  for (let k = from; k <= to; k++) {
    if ([k - s, k, k + s].every((i) => skin[i] === bare[i])) continue;
    const [mine, face] = [angle(skin, k), angle(bare, k)];
    worst = Math.max(worst, Math.min(Math.abs(mine), Math.abs(mine - face)));
  }
  return worst;
};
const bareEdges = new Map();
export const turn = (art) => {
  if (!bareEdges.has(art.head)) {
    const m = raster(bareOf(art), art.headT, FINE, CHEEK);
    bareEdges.set(art.head, fineEdge((q) => m[q] === 1));
  }
  return worstTurn(cheekSkin(art), bareEdges.get(art.head), Math.round(0.7 * FINE), row(51), row(69));
};
export const open = (art) => slope(cheekSkin(art), row(47), row(60));
export const bulge = (art) => {
  const xs = cheekSkin(art);
  let worst = 0;
  for (let y = 40; y <= 54; y += 0.25) worst = Math.max(worst, (xs[row(y)] - xs[row(40)]) / FINE - 0.09 * (y - 40));
  return worst;
};

const loops = new Map();
export const sideAt = (shapes, y, way) => {
  let far = -Infinity;
  for (const s of shapes) {
    if (!loops.has(s.d)) loops.set(s.d, pathPoints(s.d, 24));
    for (const loop of loops.get(s.d)) loop.forEach(([bx, by], i) => {
      const [ax, ay] = loop[(i || loop.length) - 1];
      if ((ay - y) * (by - y) > 0 || ay === by) return;
      const x = ax + ((bx - ax) * (y - ay)) / (by - ay);
      if (x > 50) far = Math.max(far, way * x);
    });
  }
  return way * far;
};
