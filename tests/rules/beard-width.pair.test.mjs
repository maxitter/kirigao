// 役割: 「形の決まり」の契約テスト。口のまわりの ひげ × 口の組。口の横で いちばん広く、あごへ せまくなる。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-width.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { beardFace, CHIN_BOX, CHIN_RES, withBeard } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';

/** 口のまわりの ひげの、あごの線の所の はば ÷ 口の高さの はば の上限 */
const FOOT_MAX = 0.9;

/** 口のまわりの ひげの はば（枠の座標。左右の半分）: top = 口の高さで いちばん広い所 / foot = あごの線の 上 1 の所 */
function sideWidths(art) {
  const W = CHIN_BOX.span * CHIN_RES;
  const box = { ...CHIN_BOX, y: 50 };
  const p = paint(art, CHIN_RES, box);
  const layer = (k) => p.masks[p.keys.indexOf(k)] ?? new Uint8Array(W * W);
  const [head, on, out, lips] = ['head', 'beard', 'beardOut', 'mouth'].map(layer);
  const half = (y) => {
    let x = W - 1;
    while (x > W / 2 && !on[y * W + x] && !out[y * W + x]) x--;
    return (x + 1 - W / 2) / CHIN_RES;
  };
  const rows = Array.from({ length: W }, (_, y) => y);
  const lip = rows.filter((y) => lips.subarray(y * W, (y + 1) * W).some((v) => v > 0));
  const jaw = rows.findLast((y) => head[y * W + W / 2] > 0);
  return { top: Math.max(...rows.slice(lip[0], lip.at(-1) + 1).map(half)), foot: half(jaw - CHIN_RES) };
}

test('ひげ⑪口のまわりの ひげは、口の横で いちばん広く、あごへ せまくなる（左右のふちが まっすぐ下りた 長四角の札に 見えない。輪郭の全部 × 口の大きさ・高さの端）［F306］', () => {
  const bad = [];
  for (const shape of every('shape')) for (const mouth of [0, 2, 5, 10, 14, 16, 19]) for (const mouthSize of [0, 3, 6]) for (const mouthY of [0, 3, 6]) {
    const { top, foot } = sideWidths(beardFace({ beard: 9, shape, mouth, mouthSize, mouthY }));
    if (!(foot / top <= FOOT_MAX)) bad.push(`${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize} 高さ ${mouthY}: ${(foot / top).toFixed(2)}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑪: 長四角の ひげは 出る［F306］', () => {
  const f = '#48352b';
  const block = [{ k: 'p', d: 'M41 54 H59 V90 H41 Z', f }];
  const { top, foot } = sideWidths(withBeard([['beardOut', block], ['beard', block]]));
  assert.ok(foot / top > FOOT_MAX * 1.05);
});
