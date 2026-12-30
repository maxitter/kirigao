// 役割: 前髪の横の毛束とおろした髪の間に、肌のくさびがあかない
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-wedge.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every } from './lib/hairBase.mjs';
import { SLIT_MAX, slitOf } from './lib/hairInner.mjs';
import { checkCheekWedge } from './lib/hairWedge.mjs';

test('F60｜前髪N: 前髪の横の毛束と うしろ髪の横の面の間に、肌の くさびが あかない（前髪の全部 × 横をおろした うしろ髪の全部 × 輪郭の全部）〔輪郭を 4 つに分けた 1 つめ〕', () => checkCheekWedge(every('shape').filter((_, i) => i % 4 === 0)));

test('F60｜検査が効いている 前髪N: ほおへ突き出た 毛束の先は 出る。うしろ髪に 合流する 毛束は 出ない', () => {
  const lock = (d) => slitOf({ ...faceArt({ ...BASE, front: 0, back: 3 }), groups: faceArt({ ...BASE, front: 0, back: 3 }).groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes: [{ k: 'p', d, f: '#333333' }] } : g)) });
  const thorn = lock('M75.6 26 C78 31 79 37 78.9 43 C78.6 49.4 74 55.6 68.2 60 C70 56.4 71.2 52 71.4 47 C71.6 41 73.6 33 75.6 26 Z');
  assert.ok(thorn > SLIT_MAX * 1.5, `とげを 見のがす ${thorn}`);
  assert.ok(lock('M75.6 26 C78 31 79 37 79 43 V62 H75.8 C72 58 70.4 52 71.4 45 C71.6 39 73.6 33 75.6 26 Z') <= SLIT_MAX);
});
