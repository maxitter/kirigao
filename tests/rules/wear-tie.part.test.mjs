// 役割: 「形の決まり」の契約テスト。ネクタイの結び目と、ブラウスの丸えりの影。服 1 種 × 標準の台で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-tie.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { wear, WEAR_NAMES } from '../../src/core/wear.ts';
import { every, RES } from './lib/face-paint.mjs';
import { TIED } from './lib/face-tags.mjs';
import { cutPaper, layered } from './lib/face-wear.mjs';

/** 高さ y で、色 set の紙が 見えている はば */
const seenWidth = (w, y, set) => {
  const { at, color } = layered(w);
  let n = 0;
  for (let k = 0; k < 24 * RES; k++) if (set.includes(color(at(38 + k / RES, y)))) n++;
  return n / RES;
};

/** ネクタイの [結び目（高さ 85.5）, すぐ下（高さ 88.5）] の 見える はば。首は 20 */
const tieWidth = (w) => { const colors = w.tie.map((sh) => sh.f); return [85.5, 88.5].map((y) => seenWidth(w, y, colors)); };

test('服⑰ネクタイの 結び目は 首の 4分の1 くらい・すぐ下も 近い はば（ひもに見えない）［F334］', () => {
  for (const [kind, pick] of Object.entries(TIED)) {
    const w = wear(Number(kind), '#3b5b8c', 0);
    const [knot, below] = tieWidth({ ...w, tie: pick(w) });
    assert.ok(knot >= 4.8 && knot <= 6.7, `${WEAR_NAMES[kind]}: 結び目 ${knot}`);
    assert.ok(below >= 3.75 && below <= knot, `${WEAR_NAMES[kind]}: すぐ下 ${below}`);
  }
});

test('検査が効いている 服⑰: 直す前の 細い結び目は 出る［F334］', () => {
  const tie = [cutPaper('M48.6 87.2 H51.4 L55 130 H45 Z', '#3b5b8c'), cutPaper('M47.3 82.2 Q50 81.4 52.7 82.2 L51.5 87.2 H48.5 Z', '#223344')];
  const [knot, below] = tieWidth({ ...wear(4, '#3b5b8c', 0), front: tie, tie });
  assert.ok(knot < 4.5 && below < 3.3, `${knot} ${below}`);
});

/** 結び目の 上の辺の 両はしから、まん中へ これだけ 入った所まで、えり（結び目より 上の紙）の下に かくれている（枠の座標。いまの形は 1.0 でも 通る） */
const KNOT_TUCK = 0.5;

/** 結び目の 上の辺（パスの 始まりの点 → Q の 終わりの点）のうち、はしの近くで えりの下に かくれていない点 */
const knotBare = (w, knot) => {
  const { at, list } = layered(w);
  const id = list.indexOf(knot);
  const n = knot.d.match(/-?\d+(\.\d+)?/g).map(Number);
  const [a, c, b] = [[n[0], n[1]], [n[2], n[3]], [n[4], n[5]]];
  const edge = (t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t ** 2 * b[i]);
  const out = [];
  for (const side of [0, 1]) {
    for (let k = 0; k <= 2; k++) {
      const s = (KNOT_TUCK * k) / 2 / Math.abs(b[0] - a[0]);
      const [x, y] = edge(side === 0 ? s : 1 - s);
      // 辺の すぐ下（結び目の中）の点で、いちばん上の紙が 結び目より 上の紙（えり）か
      if (!(at(x, y + 0.15) > id)) out.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  return out;
};

test('服㉔ネクタイの 結び目の 上の辺は、左右の えりの下から 出てくる（えりの開きの中に 角を 置かない。えりの先の上に 細い とがりが 乗らない。輪郭の全部）［F314］', () => {
  const bad = [];
  for (const [kind, pick] of Object.entries(TIED)) {
    for (const shape of every('shape')) {
      const w = wear(Number(kind), '#3b5b8c', shape);
      const bare = knotBare(w, pick(w).at(-1));
      if (bare.length) bad.push(`${WEAR_NAMES[kind]} × ${SHAPE_NAMES[shape]}: ${bare.join(' / ')}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('検査が効いている 服㉔: 上の辺の はしが えりの開きの中にある 結び目（直す前の形）は 出る［F314］', () => {
  const w = wear(4, '#3b5b8c', 0);
  const old = cutPaper('M47.8 82.2 Q50 81.5 52.2 82.2 L53.5 84.2 L52.2 87.4 H47.8 L46.5 84.2 Z', '#223344');
  const front = w.front.map((sh, i) => (i === 1 ? old : sh));
  assert.ok(knotBare({ ...w, front }, old).length >= 2);
});

/** 丸えりの 内側の影の 見える はば（右。高さごと）: 首の上で、えりの紙の 内側に 見える分 */
const innerRim = (w, y) => seenWidth(w, y + w.drop, [w.under[0].f]) / 2;

test('服㉑ブラウスの 丸えりの 内側の影は、上のはしへ 細く消える（途中から急に 始まらない・途中で 消えない。左右とも）［F335］', () => {
  const w = wear(20, '#3b5b8c', 0);
  assert.ok(innerRim(w, 76.4) <= 0.25, `上のはし ${innerRim(w, 76.4)}`);
  for (const y of [78.5, 79.5, 80.5, 81.5]) assert.ok(innerRim(w, y) >= 0.4, `高さ ${y}: ${innerRim(w, y)}`);
});

test('検査が効いている 服㉑: 首のはしに たてに沿う えりでは、上の ほうの影が 消える［F335］', () => {
  const w = wear(20, '#3b5b8c', 0);
  const flap = 'M60 76 C64.4 77.6 66 82.2 63 85.8 C60.2 89 54.6 89.2 50.3 86.6 L50.3 85 C55 85 59.4 82.2 60 76 Z';
  const old = { ...w, under: [{ ...w.under[0], d: 'M50 84.1 C54.6 84.1 58.8 81.6 60 75.7 V82 L50 87 L40 82 V75.7 C41.2 81.6 45.4 84.1 50 84.1 Z' }], front: [{ ...w.front[0], d: flap }, { ...w.front[1], d: `M40 76 C35.6 77.6 34 82.2 37 85.8 C39.8 89 45.4 89.2 49.7 86.6 L49.7 85 C45 85 40.6 82.2 40 76 Z` }] };
  assert.ok(innerRim(old, 78.5) < 0.4, `${innerRim(old, 78.5)}`);
});
