// 役割: 「形の決まり」の契約テスト。まゆの形（まゆがしらの丸み・アーチ・ブーメラン・ハの字）。まゆ 1 種ずつで合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-brows.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { HEAD_SX, HEAD_SY } from '../../src/core/base.ts';
import { brow as browOf, BROW_NAMES } from '../../src/core/features.ts';
import { reachOf } from '../../src/core/fit.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { INK } from '../../src/core/palette.ts';
import { colorsOf, corners, edges, every } from './lib/face-paint.mjs';

/** まゆがしらの いちばん とがった所: ふちの点を中心にした小さな丸（半径は まゆの太さの 0.35 倍）の中で、まゆの紙が しめる割合。まっすぐな ふちは 0.5・直角の角は 0.25 */
const HEAD_ROUND = 0.375;
const HEAD_RES = 48;

function browHead(shapes) {
  const pts = reachOf(shapes).pts;
  const x0 = Math.min(...pts.map((p) => p[0]));
  const y0 = pts.find((p) => p[0] === x0)[1];
  const box = { x: x0 - 1, y: y0 - 2.5, span: 5 };
  const n = box.span * HEAD_RES;
  const mask = raster(shapes, undefined, HEAD_RES, box);
  const on = (x, y) => (x >= 0 && y >= 0 && x < n && y < n ? mask[y * n + x] : 0);
  let left = 0;
  while (!Array.from({ length: n }, (_, y) => on(left, y)).some(Boolean)) left++;
  const tall = (x) => { let c = 0; for (let y = 0; y < n; y++) c += on(x, y); return c; };
  const thick = tall(left + HEAD_RES);
  const r = Math.max(4, Math.round(thick * 0.35));
  let least = 1;
  for (let x = left; x < left + thick; x++) for (let y = 0; y < n; y++) {
    if (!on(x, y) || (on(x, y - 1) && on(x, y + 1) && on(x - 1, y) && on(x + 1, y))) continue;
    let [all, ink] = [0, 0];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) { all++; ink += on(x + dx, y + dy); }
    least = Math.min(least, ink / all);
  }
  return least;
}

test('顔⑦まゆがしらは、上も下も 丸い（下だけ とがった角が残って、斜めに切った ちくわに見えない。まゆの全部）［F260］', () => {
  for (const kind of every('brow').slice(1)) assert.ok(browHead(browOf(kind, INK)) > HEAD_ROUND, `まゆ ${kind} ${BROW_NAMES[kind]}: ${browHead(browOf(kind, INK)).toFixed(3)}`);
  // 検査が効いている: 上の角だけ丸めた まゆがしら（下の角が立つ）
  const cut = { k: 'p', d: 'M-4 -0.9 C-1 -2 2 -1.6 4.5 0.6 C2 -0.4 -1 -0.6 -4 1 L-4.6 1.2 Q-5 -0.6 -4 -0.9 Z', f: INK, s: INK, w: 0.1 };
  assert.ok(browHead([cut]) < HEAD_ROUND * 0.95, `反例: ${browHead([cut]).toFixed(3)}`);
});

/** まゆの紙の、内のはし（まゆがしら）と 外のはし（まゆじり）の 高さ・いちばん高い所の横の位置 */
function browArc(shapes) {
  const pts = shapes.flatMap((sh) => pathPoints(sh.d, 60).flat());
  const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
  const mid = (from, to) => { const ys = pts.filter(([x]) => x >= from && x <= to).map((p) => p[1]); return (Math.min(...ys) + Math.max(...ys)) / 2; };
  const top = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  return { head: mid(x0, x0 + 0.8), tail: mid(x1 - 0.8, x1), peak: (top[0] - x0) / (x1 - x0) };
}

test('顔⑧アーチの まゆは、まゆがしらが まゆじりより 低くない・山は まん中より 外（まゆがしらが低いと、怒った顔に見える）［F261］', () => {
  const flaws = (shapes) => { const a = browArc(shapes); return [a.head > a.tail - 0.1 && 'まゆがしらが低い', a.peak < 0.53 && '山が内寄り'].filter(Boolean); };
  assert.deepEqual(flaws(browOf(BROW_NAMES.indexOf('アーチ'), INK)), []);
  assert.deepEqual(flaws([{ k: 'p', d: 'M-4.8 1.1 Q-0.6 -3.4 5 1.1 Q-0.6 -2.4 -4.8 2 Z', f: INK }]), ['まゆがしらが低い', '山が内寄り']);
});

test('顔⑯アーチの まゆじりは 急に折れない・まゆの山に 角が無い（ブーメランに見えない）・こまりと ハの字は 曲がり方が ちがう［F261］', () => {
  /** まゆの まん中の線（横に 12 等分した所の、上下のふちの まん中。枠の縦横比に直す） */
  const spine = (shapes) => { const cols = edges(colorsOf(shapes)); return Array.from({ length: 13 }, (_, i) => cols[Math.round(((cols.length - 1) * (0.5 + i)) / 13)]).map(([x, a, b]) => [x * HEAD_SX, ((a + b) / 2) * HEAD_SY]); };
  const slope = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const tail = (shapes) => { const s = spine(shapes); return slope(s[10], s[12]); };
  assert.ok(tail(browOf(4, INK)) < 42, `まゆじりの傾き ${tail(browOf(4, INK)).toFixed(0)} 度`);
  assert.ok(tail([{ k: 'p', d: 'M-4.7 -0.35 C-1.7 -1.6 2.9 -3.4 5.3 1.5 C2.9 -2.8 -1.7 -0.7 -4.7 0.55 Z', f: INK, s: INK, w: 0.5 }]) > 42 * 1.05, '反例: 釣り針');
  // はしの丸み・まゆじりの先を のぞいた 上下のふち
  const peak = (sh) => corners(sh.d, ([x]) => x > -3 && x < 3.6);
  for (const kind of every('brow').slice(1)) if (browOf(kind, INK)[0].k === 'p' && kind !== 3) { const { dent, tip } = peak(browOf(kind, INK)[0]); assert.ok(Math.max(dent, tip) < 12, `まゆ ${kind} ${BROW_NAMES[kind]}: ${dent.toFixed(0)} / ${tip.toFixed(0)} 度`); }
  assert.ok(peak({ d: 'M-4.2 0.15 L1.4 -1.2 L5 0.5 L1.6 -0.1 L-4 1.2 Z' }).tip > 12 * 1.5, '反例: ブーメラン');
  /** 両はしを結ぶ線からの、まん中の ずれ（正 = 下へ くぼむ） */
  const sag = (shapes) => { const s = spine(shapes); return s[6][1] - (s[0][1] + s[12][1]) / 2; };
  assert.ok(sag(browOf(8, INK)) > 0.4 && Math.abs(sag(browOf(13, INK))) < 0.25, `こまり ${sag(browOf(8, INK)).toFixed(2)}・ハの字 ${sag(browOf(13, INK)).toFixed(2)}`);
});

test('顔㉒ハの字の まゆは、上へ ゆるく ふくらむ弧（まっすぐな くさびに見えない）［F261］', () => {
  /** まん中の線の、両はしを結ぶ線からの ずれ（負 = 上へ ふくらむ） */
  const bend = (shapes) => { const c = edges(colorsOf(shapes)); const at = (k) => { const [, a, b] = c[Math.round((c.length - 1) * k)]; return ((a + b) / 2) * HEAD_SY; }; return Math.min(...[0.3, 0.4, 0.5].map((k) => at(k) - (at(0.12) + ((at(0.95) - at(0.12)) * (k - 0.12)) / 0.83))); };
  const old = [{ k: 'p', d: 'M-3.09 -1.96 C-0.76 -1.1 1.4 -0.02 3.8 1.4 C1.4 0.82 -1.18 0.03 -3.51 -0.84 C-4.26 -1.12 -3.84 -2.24 -3.09 -1.96 Z', f: INK, s: INK, w: 0.5 }];
  assert.ok(bend(browOf(13, INK)) < -0.12, `${bend(browOf(13, INK)).toFixed(2)}`);
  assert.ok(bend(old) > -0.12 * 0.8, `反例: くさび ${bend(old).toFixed(2)}`);
});
