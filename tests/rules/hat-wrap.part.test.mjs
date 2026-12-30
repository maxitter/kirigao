// 役割: 巻く物・はさむ物（カチューシャ・ヘッドホン・はちまき・ヘアバンド）の、頭への付き方
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-wrap.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints, sym as symOf } from '../../src/core/geom.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { RES, every, gray } from './lib/hairBase.mjs';
import { WRAP_MIN, WRAP_OUT, WRAP_STEP, wearing, wrapSides, wrapStep } from './lib/hairHatSide.mjs';
import { TIP_WIDE, tipOf } from './lib/hairInner.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 頭を 巻く・はさむ かぶり物（カチューシャ・ヘッドホン・はちまき・ヘアバンド） */
const WRAPS = tagged('hat', 'wrap');
test('F163｜帽①頭を 巻く・はさむ物（カチューシャ・ヘッドホン・はちまき・ヘアバンド）は、左右とも 頭（髪）の輪郭まで届く（手前で切れない）', () => {
  const bad = [];
  for (const kind of WRAPS) {
    for (const [front, back] of [[8, 0], [3, 3], [3, 7], [3, 10], [0, 0], [1, 0]]) {
      // はちまきは、帯の紙だけを測る（結び目と たれは、帯が 手前で切れていても 輪郭の外に見える）
      const art = faceArt({ ...BASE, hat: kind, front, back });
      const sides = wrapSides(kind === 12 ? wearing(art, [hat(12, '#888888').front[1]]) : art);
      if (Math.min(...sides) < WRAP_MIN) bad.push(`${HAT_NAMES[kind]} × 前髪 ${front} × うしろ髪 ${back}: 輪郭に届く高さ 左 ${sides[0]}・右 ${sides[1]}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F163｜検査が効いている 帽①: 頭の手前で 切れる帯・髪の表面で 終わる棒は、輪郭に届かない', () => {
  const tape = { k: 'p', d: 'M24.2 39.2 Q50 34 75.8 39.2 L76.1 44.4 Q50 39.2 23.9 44.4 Z', f: '#888888' };
  const stick = { k: 'p', d: 'M23 43 C23.5 29 34 21.5 50 21.5 C66 21.5 76.5 29 77 43', s: '#888888', w: 3.4 };
  for (const sheet of [tape, stick]) assert.ok(Math.max(...wrapSides(wearing(faceArt({ ...BASE, hat: 12, front: 8, back: 0 }), [sheet]))) < WRAP_MIN);
});

/** 耳当てが 頭（顔・髪）の紙に 重なる面積（枠の座標の平方。左右の小さいほう）の下限 */
const CUP_ON_HEAD = 8;
const cupOnHead = (art) => {
  const p = paint(art, RES);
  const at = p.keys.indexOf('hat');
  const head = p.masks[p.keys.indexOf('head')];
  const n = [0, 0];
  // 耳の高さ（枠の座標で 46〜58）の、顔の紙と 耳当ての 重なり
  for (let y = 46 * RES; y < 58 * RES; y++) for (let x = 0; x < p.size; x++) if (head[y * p.size + x] && p.masks[at][y * p.size + x]) n[x < 50 * RES ? 0 : 1]++;
  return Math.min(...n) / (RES * RES);
};
test('F176｜帽②ヘッドホンの耳当ては、どの輪郭でも ほおに ふれる（耳から はなれて 宙に浮かない）', () => {
  const bad = [];
  for (const shape of every('shape')) for (const front of [0, 8]) {
    const area = cupOnHead(faceArt({ ...BASE, hat: 11, shape, front, back: 0 }));
    if (area < CUP_ON_HEAD * (front ? 0.25 : 1)) bad.push(`${SHAPE_NAMES[shape]} × 前髪 ${front}: 重なり ${area}`);
  }
  assert.deepEqual(bad, []);
  // 検査が効いている: 頭から はなれた 細長い板
  const board = (x) => ({ k: 'p', d: `M${x} 44 H${x + 8} V62 H${x} Z`, f: '#888888' });
  assert.equal(cupOnHead(wearing(faceArt({ ...BASE, hat: 11, front: 8, back: 0 }), [board(15), board(77)])), 0);
});

const HAT_HEADS = [[8, 0], [3, 3], [0, 0]];
test('F161｜帽⑫カチューシャ・ヘアバンドの先は、輪郭を ななめに横切って 奥へ回る（細い棒の先が 髪の上で 終わらない。短い髪・長い髪・髪なし）', () => {
  for (const kind of tagged('hat', 'arc')) for (const [front, back] of HAT_HEADS) {
    const wide = tipOf(faceArt({ ...BASE, hat: kind, front, back }), 4);
    const least = TIP_WIDE[kind] * (front ? 1 : 0.856);
    assert.ok(wide > least, `${HAT_NAMES[kind]} × 前髪 ${front}: 先の幅 ${wide}`);
  }
  // 検査が効いている: 輪郭に沿って 細く下りて、髪の上で 切れる先
  const art = faceArt({ ...BASE, hat: 7, front: 3, back: 3 });
  const stick = gray(symOf('M50 20.4 C66 20.4 78 29.4 79.7 43.6 L79.4 47.4 L78.9 47.4 C77.6 32.6 65.4 24 50 24'), 0.7);
  assert.ok(tipOf(wearing(art, [stick]), 4) < TIP_WIDE[7]);
  const point = gray(symOf('M50 20.8 C62 20.8 72.4 25.6 77.6 34.4 C79.4 38 79.8 42 79.6 46 C75 34.6 64 27.8 50 27.8'), 0.8);
  assert.ok(tipOf(wearing(art, [point]), 4) < TIP_WIDE[19]);
});

/** はちまきの たれが、右がわに 2本 並んで見える高さ（枠の座標。1本の幅は 1.5 以上） */
const twoTails = (art) => {
  const p = paint(art, RES);
  const cloth = p.keys.map((k) => k === 'hat' || k === 'hatBehind');
  let rows = 0;
  for (let y = 0; y < p.size; y++) {
    const runs = [];
    for (let x = 70 * RES, from = -1; x <= p.size; x++) {
      const on = x < p.size && cloth[p.top[y * p.size + x]];
      if (on && from < 0) from = x;
      if (!on && from >= 0) { runs.push((x - from) / RES); from = -1; }
    }
    if (runs.filter((w) => w >= 1.5).length >= 2) rows++;
  }
  return rows / RES;
};
const TAILS_MIN = 3;
test('F172｜帽⑮はちまきは、結び目が 帯の はしに かぶさり、たれが 2本とも 見える（髪の無い頭でも 耳の うしろに かくれない。耳の全部 × 輪郭の全部）', () => {
  const [tails, band, knot] = hat(12, '#888888').front;
  const end = Math.max(...pathPoints(band.d).flat().map(([x]) => x));
  const xs = pathPoints(knot.d).flat().map(([x]) => x);
  assert.ok(Math.min(...xs) < end - 1 && Math.max(...xs) > end + 1, '結び目が 帯の はしに かぶさっていない');
  assert.ok(tails, 'たれ');
  let least = 99;
  for (const [front, back] of HAT_HEADS) for (const ear of every('ear')) for (const shape of every('shape')) {
    const n = twoTails(faceArt({ ...BASE, hat: 12, front, back, ear, shape }));
    least = Math.min(least, n);
    assert.ok(n >= TAILS_MIN, `前髪 ${front} × 耳 ${ear} × ${SHAPE_NAMES[shape]}: 2本に見える高さ ${n}`);
  }
  // 検査が効いている: 短い 幅広の布に 切れこみを 1つ入れた たれ（頭のうしろ）
  const bare = faceArt({ ...BASE, hat: 12, front: 0, back: 0 });
  const g = bare.groups.find((x) => x.key === 'hat');
  const fork = gray('M76 38 L82 39 C87 42 90.4 45.6 93 50.6 L88.6 53.2 C85.6 48.6 81.6 45.6 76 44 Z M76 38 L82 40 C84.6 45.6 86 51 86 57.4 L81.2 57.6 C80.6 52 79 47.4 76 44 Z');
  const old = { ...bare, groups: [{ ...g, key: 'hatBehind', shapes: [fork] }, ...bare.groups.map((x) => (x === g ? { ...g, shapes: [band] } : x))] };
  assert.ok(twoTails(old) < TAILS_MIN);
});

/** 横の輪郭が ふつうの頭の髪 と 髪の無い頭 */
const WRAP_HEADS = [[8, 0], [3, 3], [3, 7], [2, 0], [16, 0], [0, 0], [1, 0]];
test('F162｜帽㉒カチューシャ・ヘアバンドは、頭の輪郭に かどを 作らない（外へ出る量は わずかで、上から下へ なめらかに増える。短い髪・長い髪・髪なし）', () => {
  for (const kind of tagged('hat', 'arc')) for (const [front, back] of WRAP_HEADS) {
    const art = faceArt({ ...BASE, hat: kind, front, back });
    const [out, step] = wrapStep({ hat: kind, front, back }, art.groups.find((g) => g.key === 'hat').shapes[0]);
    assert.ok(out < WRAP_OUT && step < WRAP_STEP, `${HAT_NAMES[kind]} × 前髪 ${front} × うしろ髪 ${back}: 外へ ${out}・急な増え方 ${step}`);
  }
  // 検査が効いている: 上の線の先で 急に外へ出る帯（髪のある頭・髪の無い頭）
  const old = { 8: 'M50 20.6 C62.4 20.6 71.6 24.6 77.3 31.2 Q79.3 35.2 79.8 40.6 C72.8 32.6 63.8 28 50 28', 0: 'M50 20.6 C61.2 20.6 69.8 24.6 75.1 31.2 Q77.8 35.2 78.6 40.6 C71.4 32.6 63 28 50 28' };
  for (const front of [8, 0]) assert.ok(wrapStep({ hat: 19, front, back: 0 }, gray(symOf(old[front]), 0.6))[1] > WRAP_STEP, `反例 前髪 ${front}`);
});
