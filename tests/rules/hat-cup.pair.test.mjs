// 役割: ヘッドホンのクッションは、ほおにふれる
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-cup.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { hat } from '../../src/core/hats.ts';
import { every } from './lib/hairBase.mjs';
import { wearing } from './lib/hairHatSide.mjs';
import { HAIR_KEY } from './lib/hairPins.mjs';

/** クッションの まん中の高さで、クッションと ほおの間に 髪が はば 1 未満の すじで 見える 高さの合計（左右の合計） */
const CUSHION_BOX = { x: 14, y: 40, span: 72 };
const slits = (art) => {
  const R = 12;
  const p = paint(art, R, CUSHION_BOX);
  const [at, size] = [p.keys.indexOf('hat'), p.size];
  const hairAt = (q) => p.top[q] >= 0 && HAIR_KEY.test(p.keys[p.top[q]]);
  let n = 0;
  for (let y = Math.round((45 - CUSHION_BOX.y) * R); y < (54 - CUSHION_BOX.y) * R; y++) for (const step of [1, -1]) {
    let x = size / 2;
    while (x > 0 && x < size && p.top[y * size + x] !== at) x += step;
    let w = 0;
    for (let k = x - step; hairAt(y * size + k); k -= step) w++;
    if (w > 0 && w < R && p.keys[p.top[y * size + x - step * (w + 1)]] === 'head') n++;
  }
  return n / R;
};
test('F176・F177｜かざり④ヘッドホンの クッションは ほおに ふれる（間に 髪の細い すじが はさまらない。うしろ髪の全部 × 輪郭の全部）', () => {
  for (const back of every('back')) for (const shape of every('shape')) assert.ok(slits(faceArt({ ...BASE, hat: 11, front: 3, back, shape })) < 0.3, `うしろ髪 ${back}・輪郭 ${SHAPE_NAMES[shape]}`);
  // 検査が効いている: 直す前の クッション（1.2 せまい）
  const old = [...hat(11, '#888888').front];
  const at = old.findIndex((s) => s.d.startsWith('M71.2 53'));
  assert.ok(at >= 0);
  old[at] = { ...old[at], d: 'M72.4 53 C72.4 47.6 74.2 45 76.6 45 L80 45 L80 61 L76.6 61 C74.2 61 72.4 58.4 72.4 53 Z M27.6 53 C27.6 47.6 25.8 45 23.4 45 L20 45 L20 61 L23.4 61 C25.8 61 27.6 58.4 27.6 53 Z' };
  assert.ok(slits(wearing(faceArt({ ...BASE, hat: 11, front: 3, back: 7 }), old)) > 3, `反例 ${slits(wearing(faceArt({ ...BASE, hat: 11, front: 3, back: 7 }), old))}`);
});
