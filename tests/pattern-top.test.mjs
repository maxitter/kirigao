// 役割: 型紙の約束 2（頭の上の玉 × 前髪）の点検。1段目 = 玉のある髪型1つずつ（標準の前髪・いちばん高い前髪・いちばん細い輪郭）を絵で / 2段目 = 玉 × 前髪の全部の組を、寸法だけで（絵を塗らない）
//   頭の上に玉のある髪型を足す時は、hairBack/buns.ts の BALLS に玉の寸法を書く。前髪を足す時は、何も書かなくてよい（上のふちは形から測る）。立つ毛・はね毛のある前髪だけ、hairFront.ts の STAND_ROWS・TUFTS に置き場所を書く
// 使い方: node --test tests/pattern-top.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/audit/audit.ts';
import { headPath, SHAPE_NAMES } from '../src/core/base.ts';
import { matOf } from '../src/core/bounds.ts';
import { faceArt } from '../src/core/draw.ts';
import { pathPoints } from '../src/core/geom.ts';
import { BACK_NAMES, back, cradleOf, movesTuft, seatFront, tuftBeside } from '../src/core/hairBack.ts';
import { BALLS, lineOf, seatOf } from '../src/core/hairBack/buns.ts';
import { front, FRONT_NAMES, STAND_ROWS, TUFTS } from '../src/core/hairFront.ts';
import { CROWN, hiddenShare, pocket, topLine } from '../src/core/pattern/topLine.ts';
import { HIDDEN_OK, placed, POCKET_OK, rangeOf, seatsOf, SMALL_BALL } from '../src/core/pattern/topSeat.ts';
import { bedsOf, collides, rowFor, tuftTurn } from '../src/core/pattern/topStand.ts';
import { CURLY_BACKS, wornFace } from '../src/core/pairs.ts';
import { BASE } from '../src/index.ts';

const KINDS = Object.keys(BALLS).map(Number);
/** 玉のある髪と一緒に描かれる前髪（「なし」・刈った髪は、wornFace が別の組に替える） */
const FRONTS = FRONT_NAMES.map((_, f) => f).filter((f) => { const w = wornFace({ ...BASE, front: f, back: KINDS[0] }); return w.front === f && w.back === KINDS[0]; });
const HAIR = matOf(faceArt({ ...BASE, front: 3, back: 15 }).groups.find((g) => g.key === 'hairBehind').t);
/** 一覧の絵の上のはし（枠の座標）と、あけておく高さ */
const [TILE_TOP, ROOM] = [-10, 1];
const TIGHT = 0.021;

/** 玉1つの約束の数。破っている物の名前を返す（空なら合格） */
function faults(ball, seat, line) {
  const at = placed(ball, seat);
  const [deep, usual] = [hiddenShare(line, at), hiddenShare(CROWN, ball)];
  const out = [];
  if (deep > Math.max(usual, HIDDEN_OK) + TIGHT) out.push(`沈む ${deep.toFixed(2)}`);
  if (deep < Math.min(usual, 0.1) - TIGHT) out.push(`浮く ${deep.toFixed(2)}`);
  if (HAIR[3] * (at.y - at.ry) + HAIR[5] < TILE_TOP + ROOM) out.push('枠の上で切れる');
  if (pocket(line, at) > POCKET_OK) out.push('下に小さなすきま');
  return out;
}
const seatsFor = (kind, f, cradle = cradleOf(kind, f)) => BALLS[kind].map((_, i) => seatOf(seatFront(kind, f, cradle), i));

test('1段目: 髪型が頭の上に玉を描くなら、BALLS に寸法がある・書いた寸法と描いた玉が同じ場所', () => {
  for (let kind = 0; kind < BACK_NAMES.length; kind++) {
    // 頭じゅうが巻き毛の髪型の、ふちの巻き毛は玉ではない（巻いた前髪とだけ重なる）
    if (CURLY_BACKS.includes(kind)) continue;
    const drawn = back(kind, '#333333', '#222222').behind.filter((s) => s.k === 'e' && hiddenShare(CROWN, s) < 0.5);
    const balls = BALLS[kind] ?? [];
    if (drawn.length) assert.equal(drawn.length, balls.length, `${BACK_NAMES[kind]}: 頭の上の玉が BALLS に無い`);
    drawn.forEach((s, i) => assert.ok(Math.hypot(s.x - balls[i].x, s.y - balls[i].y, s.rx - balls[i].rx, s.ry - balls[i].ry) < 0.01, `${BACK_NAMES[kind]}: 玉の寸法がちがう`));
  }
  // ゆるおだんご（パスの玉）も、書いただ円におさまる
  const [ball] = BALLS[34];
  const pts = pathPoints(back(34, '#333333', '#222222').behind[1].d).flat();
  assert.deepEqual([Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))].map((v) => Math.round(v * 10) / 10), [ball.x - ball.rx, ball.x + ball.rx, ball.y - ball.ry, ball.y + ball.ry].map((v) => Math.round(v * 10) / 10));
});

test('1段目: 玉のある髪型1つずつ、標準の前髪・いちばん高い前髪・いちばん細い輪郭で、頭とつながり、枠から切れず、背景の穴が無い', () => {
  const wide = (shape) => { const xs = pathPoints(headPath(shape)).flat().map((p) => p[0]); return Math.max(...xs) - Math.min(...xs); };
  const slim = SHAPE_NAMES.map((_, s) => s).reduce((a, b) => (wide(b) < wide(a) ? b : a));
  const top = (f) => Math.min(...lineOf(f));
  const high = FRONTS.reduce((a, b) => (top(b) < top(a) ? b : a));
  for (const kind of KINDS) {
    for (const f of [3, high]) {
      for (const shape of [BASE.shape, slim]) assert.deepEqual(check(faceArt({ ...BASE, back: kind, front: f, shape })).map((v) => `${v.rule} ${v.detail}`), [], `${BACK_NAMES[kind]} × ${FRONT_NAMES[f]}`);
      seatsFor(kind, f).forEach((seat, i) => assert.deepEqual(faults(BALLS[kind][i], seat, lineOf(f, cradleOf(kind, f))), [], `${BACK_NAMES[kind]} × ${FRONT_NAMES[f]}`));
    }
  }
});

test('1段目: 立つ毛の並びを持つ前髪には、どの玉も台に収まる並びがある・はね毛は、回せば玉の範囲から出る', () => {
  for (const kind of KINDS) {
    const ranges = BALLS[kind].map(rangeOf);
    for (const f of Object.keys(STAND_ROWS).map(Number)) {
      const row = STAND_ROWS[f][rowFor(f, ranges)];
      assert.ok(row, `${BACK_NAMES[kind]} × ${FRONT_NAMES[f]}: 玉の入る台が無い（STAND_ROWS に並びを足すか、玉の範囲を直す）`);
      // 毛先は、玉の範囲に立たない
      for (const tip of row.tips) if (typeof tip !== 'number') assert.ok(!collides([tip[0], tip[0]], ranges), `${BACK_NAMES[kind]} × ${FRONT_NAMES[f]}: 毛先 ${tip} が玉の手前`);
    }
    for (const f of Object.keys(TUFTS).map(Number)) {
      const turn = movesTuft(kind, f);
      const tips = (turn ? tuftBeside(front(f, '#333333'), turn) : front(f, '#333333')).filter((s) => s.o === 1).map((s) => pathPoints(s.d)[0].reduce((a, b) => (b[1] < a[1] ? b : a)));
      for (const [x] of tips) assert.ok(!collides([x, x], ranges), `${BACK_NAMES[kind]} × ${FRONT_NAMES[f]}: はね毛の先 x ${x} が玉の手前`);
    }
  }
});

test('2段目: 玉 × 前髪の全部の組で、玉が沈まない・浮かない・枠の上で切れない・下に小さなすきまを残さない（寸法だけ）', () => {
  const bad = [];
  for (const kind of KINDS) for (const f of FRONTS) seatsFor(kind, f).forEach((seat, i) => faults(BALLS[kind][i], seat, lineOf(f, cradleOf(kind, f))).forEach((w) => bad.push(`${BACK_NAMES[kind]} × ${FRONT_NAMES[f]}: ${w}`)));
  assert.deepEqual(bad, []);
  // 玉が動かない前髪では、同じ番号（同じ紙を使い回す）
  assert.ok(KINDS.every((kind) => seatFront(kind, 3) === -1 && seatFront(kind, 5) === -1));
});

test('2段目: 並びを替えられない つんつん（はちまき・王冠の下）でも、玉は切れず、すきまを残さない。かくれる割合だけは少し深い（残した例外）', () => {
  // 横上の玉の下のすきまは、毛先と毛先の間の大きな谷（絵の点検 V3 は、わざと空けた余白として通す）
  for (const kind of KINDS) seatsFor(kind, 14, 0).forEach((seat, i) => assert.deepEqual(faults(BALLS[kind][i], seat, lineOf(14)).filter((w) => !w.startsWith('下に') || BALLS[kind][i].way === 'up'), []));
});

test('反例: 前髪に合わせずに置いた玉・浮いた玉・枠から出た玉・入る台の無い玉は、点検が落とす', () => {
  const at = (seat, f) => faults(SMALL_BALL, seat, lineOf(f)).join();
  assert.match(at([0, 0, 1], 13), /沈む/);
  assert.match(at([0, 0, 1], 35), /沈む/);
  assert.match(at([0, 3.4, 1], 3), /浮く/);
  assert.match(at([0, 4.5, 1], 14), /枠の上で切れる/);
  assert.match(at([5, 3.5, 0.85], 14), /すきま/);
  // 頭より高い壁のような前髪: 置き場所の決まりでも救えないので、落ちる
  const wall = topLine([{ k: 'p', d: 'M30 4 L70 4 L70 43 L30 43 Z', f: '#000000' }]);
  assert.match(faults(SMALL_BALL, seatsOf([SMALL_BALL], wall)[0], wall).join(), /沈む/);
  // 片がわへ大きくはみ出す玉は、どの並びの台にも入らない
  assert.equal(rowFor(14, [[45, 75]]), 0);
  assert.ok(bedsOf(STAND_ROWS[14][1]).every(([l, r]) => l > 30 && r < 70));
  // はね毛にかからない玉では、はね毛を動かさない
  assert.equal(tuftTurn(23, [[62, 76]]), 0);
  assert.ok(tuftTurn(23, [[44, 50]]) > 0);
});
