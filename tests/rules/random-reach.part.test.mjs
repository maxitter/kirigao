// 役割: 足したパーツが、おまかせの顔（src/core/random.ts）に出るかを見る。出す一覧に番号を足し忘れると、選ぶ画面にはあるのに、おまかせには1度も出ない（黙って抜ける）
//   わざと出さない物は、下の LEFT_OUT に理由つきで書く
// 入出力: なし（node --test tests/rules/random-reach.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countOf } from '../../src/core/code.ts';
import { partName } from '../../src/i18n.ts';
import { randomFace } from '../../src/core/random.ts';

const PARTS = ['shape', 'skin', 'ear', 'front', 'back', 'hairColor', 'hat', 'hatColor', 'brow', 'eye', 'nose', 'mouth', 'cheek', 'mole', 'line', 'glasses', 'glassesColor', 'beard', 'earring', 'wear', 'wearColor', 'bg'];
/** おまかせに出さない番号と、その理由 */
const LEFT_OUT = {
  front: [[0], '髪の無い頭は、選んだ人だけ'],
  back: [[24], 'サイドだけの髪は、選んだ人だけ'],
  brow: [[0, 9, 13], 'まゆなし・とても太い・ハの字は、好みが分かれる'],
  nose: [[9], 'よこ向きの鼻は、ほかの部品の向きと合わない'],
  mouth: [[8, 12, 14, 15, 18], 'への字・むすっ・口紅・さんかくは、好みが分かれる'],
};
/** 同じ順の乱数（毎回同じ顔を見る） */
const dice = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const missing = (make, times) => {
  const seen = Object.fromEntries(PARTS.map((p) => [p, new Set()]));
  for (let i = 0; i < times; i++) {
    const face = make();
    for (const p of PARTS) seen[p].add(face[p]);
  }
  return Object.fromEntries(PARTS.map((p) => [p, Array.from({ length: countOf(p) }, (_, v) => v).filter((v) => !seen[p].has(v))]).filter(([, l]) => l.length));
};

test('どのパーツも、おまかせの顔に出る（出さない物は、理由つきの一覧にある物だけ）', () => {
  const rand = dice(7);
  const out = missing(() => randomFace(rand), 40000);
  for (const p of PARTS) assert.deepEqual(out[p] ?? [], LEFT_OUT[p]?.[0] ?? [], `${p}: ${(out[p] ?? []).map((v) => `${v} ${partName(p, v, 'ja')}`).join('・')}。src/core/random.ts の出す一覧に足すか、LEFT_OUT に理由を書く`);
});
test('検査が効いている: 出す一覧から1つ抜けると、見つかる', () => {
  const rand = dice(7);
  assert.ok(missing(() => {
    const face = randomFace(rand);
    return face.back === 7 ? { ...face, back: 0 } : face;
  }, 40000).back.includes(7));
});
