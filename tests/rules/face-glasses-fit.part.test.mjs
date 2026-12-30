// 役割: 「形の決まり」の契約テスト。めがねのつる・ブリッジの届き方。めがね 1 種 × 標準の台（輪郭の全部・目の間かくと高さの端）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-glasses-fit.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { HEAD_SX, HEAD_SY, HEAD_T, headPath, SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE, countOf } from '../../src/core/code.ts';
import { glasses as glassesOf, GLASSES_NAMES, glassInner, temple } from '../../src/core/details.ts';
import { faceArt, GLASS_DY, GLASS_S, layout, NOSE_CLEAR } from '../../src/core/draw.ts';
import { dot as dotOf, fill as fillOf, line as lineOf } from '../../src/core/geom.ts';
import { FRAME } from './lib/face-glasses.mjs';
import { every } from './lib/face-paint.mjs';

/** つると 顔のふちの間の すき間は、これまで（枠の座標） */
const ARM_GAP = 0.3;
const ARM_RES = 8;
const ARM_BOX = { x: 50, y: 30, span: 40 };
const ARM_SIZE = ARM_BOX.span * ARM_RES;
const HEADS = every('shape').map((shape) => raster([fillOf(headPath(shape), '#fff')], HEAD_T, ARM_RES, ARM_BOX));

/** めがねの置き方（draw.ts の mSpots と同じ） */
function glassAt(kind, face) {
  const L = layout({ ...BASE, ...face, glasses: kind });
  const [sx, sy] = [GLASS_S / HEAD_SX, GLASS_S / HEAD_SY];
  const [gx, gy] = [Math.max(L.eyeDx + 0.2, glassInner(kind) * sx + NOSE_CLEAR), L.eyeY + GLASS_DY];
  return { gx, gy, sx, sy, t: `${HEAD_T} translate(${50 + gx} ${gy}) scale(${sx} ${sy})` };
}

/** つる arm の悪い所: 顔の外へ出る・顔のふちまで届かない・ふちの紙から はなれている */
function armFlaws(arm, frame, t, shape) {
  const [a, f, head] = [raster(arm, t, ARM_RES, ARM_BOX), raster(frame, t, ARM_RES, ARM_BOX), HEADS[shape]];
  const found = new Set();
  let [rows, joined] = [0, false];
  for (let y = 0; y < ARM_SIZE; y++) {
    let [last, edge] = [-1, -1];
    for (let x = 0; x < ARM_SIZE; x++) {
      const q = y * ARM_SIZE + x;
      if (head[q]) edge = x;
      if (!a[q]) continue;
      last = x;
      if (f[q]) joined = true;
      if (!head[q] && !head[q - 1]) found.add('顔の外へ 飛び出す');
    }
    if (last < 0) continue;
    rows++;
    if ((edge - last) / ARM_RES > ARM_GAP) found.add('顔のふちまで 届かない');
  }
  if (!rows) found.add('つるが無い');
  if (!joined) found.add('ふちの紙から はなれている');
  return [...found];
}

test('めがね②つるは、ふちの紙から 顔のふちまで 届き、顔の外へ 飛び出さない（めがねの全部 × 輪郭の全部 × 目の間かく・高さの両端とまん中）［F274］', () => {
  for (const kind of every('glasses').slice(1)) for (const shape of every('shape')) for (const eyeGap of [0, 3, 6]) for (const eyeY of [0, 3, 6]) {
    const { gx, gy, sx, sy, t } = glassAt(kind, { shape, eyeGap, eyeY });
    assert.deepEqual(armFlaws(temple(kind, FRAME, shape, gx, gy, sx, sy), glassesOf(kind, FRAME).frame, t, shape), [], `めがね ${kind} ${GLASSES_NAMES[kind]}・輪郭 ${SHAPE_NAMES[shape]}・間かく ${eyeGap}・高さ ${eyeY}`);
  }
});

test('検査が効いている めがね②: 長さを 決め打ちにした つるは、目の間が広い顔で 飛び出し・せまい顔で 届かない。ふちから はなれた つるも出る［F274］', () => {
  const bar = (x0, x1) => [fillOf(`M${x0} -3 H${x1} V-1.8 H${x0} Z`, FRAME)];
  const frame = [{ k: 'c', x: 0, y: 0, r: 6.4, s: FRAME, w: 1.5 }];
  const at = (eyeGap) => glassAt(1, { shape: 6, eyeGap }).t;
  assert.deepEqual(armFlaws(bar(5.8, 12.4), frame, at(6), 6), ['顔の外へ 飛び出す']);
  assert.deepEqual(armFlaws(bar(5.8, 12.4), frame, at(0), 6), ['顔のふちまで 届かない']);
  assert.ok(armFlaws(bar(8.5, 12.4), frame, at(3), 6).includes('ふちの紙から はなれている'));
});

/** レンズの中 = レンズの中心から、ふちの線に ぶつかるまで ぬり広げた所（枠の座標の 右半分を 1単位 16 画素） */
const LENS_RES = 16;
const LENS_BOX = { x: 50, y: 34, span: 34 };
const lensPaint = (shapes, t) => raster(shapes, t, LENS_RES, LENS_BOX);

function insideLens(kind, t) {
  const n = LENS_BOX.span * LENS_RES;
  const rim = lensPaint(glassesOf(kind, FRAME).frame.map((sh) => (sh.o === undefined ? sh : { ...sh, f: undefined })).filter((sh) => sh.s || sh.f), t);
  const dot = lensPaint([dotOf(0, 0, 0.4, '#000')], t);
  const seen = new Uint8Array(rim.length);
  const list = [dot.findIndex((v) => v)];
  seen[list[0]] = 1;
  for (let k = 0; k < list.length; k++) for (const d of [1, -1, n, -n]) { const q = list[k] + d; if (q >= 0 && q < rim.length && !rim[q] && !seen[q]) { seen[q] = 1; list.push(q); } }
  return { rim, seen, size: list.length / LENS_RES ** 2 };
}

/** 部品 shapes（ブリッジ・つる）が レンズの中に のぞく広さと、ふちの紙に ふれているか */
const pokes = (shapes, t, { rim, seen }) => {
  const on = lensPaint(shapes, t);
  return { inside: on.reduce((n, v, q) => n + (v && seen[q] ? 1 : 0), 0) / LENS_RES ** 2, joined: on.some((v, q) => v && rim[q]) };
};

/** レンズの中に のぞいてよい広さ（画素の ふちの 数え残しの分だけ） */
const POKE_MAX = 0.03;

test('めがね⑤ブリッジと つるの はしは、ふちの線の中で終わる（レンズの中に 切れはしが のぞかない・ふちから はなれない。めがねの全部 × 輪郭の全部）［F275］', () => {
  let n = 0;
  for (const kind of every('glasses').slice(1)) {
    const { t: any } = glassAt(kind, { shape: 0 });
    const lens = insideLens(kind, any);
    assert.ok(lens.size > 40 && lens.size < 200, `めがね ${kind}: レンズの中を 測れていない（${lens.size.toFixed(0)}）`);
    for (const shape of every('shape')) {
      const { t, gx, gy, sx, sy } = glassAt(kind, { shape });
      assert.equal(t, any);
      const name = `めがね ${kind} ${GLASSES_NAMES[kind]}・輪郭 ${SHAPE_NAMES[shape]}`;
      const arm = pokes(temple(kind, FRAME, shape, gx, gy, sx, sy), t, lens);
      const bar = pokes(faceArt({ ...BASE, glasses: kind, shape }).groups.find((g) => g.key === 'bridge').shapes, HEAD_T, lens);
      assert.ok(arm.inside <= POKE_MAX && arm.joined, `${name} の つる: ${JSON.stringify(arm)}`);
      assert.ok(bar.inside <= POKE_MAX && bar.joined, `${name} の ブリッジ: ${JSON.stringify(bar)}`);
      n++;
    }
  }
  assert.equal(n, (countOf('glasses') - 1) * countOf('shape'));
});

test('検査が効いている めがね⑤: ふちより 内から始まる つる・ふちの内がわまで 届く ブリッジ（直す前）は のぞく。短すぎる ブリッジは はなれる［F275］', () => {
  const { t, gx, gy } = glassAt(12, { shape: 0 });
  assert.ok(pokes([fillOf('M3.4 -2.3 L12 -2.3 L12 -1.3 L3.4 -1.3 Z', FRAME)], t, insideLens(12, t)).inside > POKE_MAX * 2);
  const w = glassAt(3, { shape: 0 });
  const bar = (end) => [lineOf(`M${50 - end} ${w.gy - 2.6} Q50 ${w.gy - 3.1} ${50 + end} ${w.gy - 2.6}`, FRAME, 1.8)];
  const from = w.gx - 7.8 * w.sx;
  assert.ok(pokes(bar(from + 0.3), HEAD_T, insideLens(3, w.t)).inside > POKE_MAX * 2);
  assert.equal(pokes(bar(from - 2.2), HEAD_T, insideLens(3, w.t)).joined, false);
  assert.ok(gx > 0 && gy > 0);
});
