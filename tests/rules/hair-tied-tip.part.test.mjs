// 役割: 結んだ束の太さ・毛先・位置
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-tied-tip.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { backFace, every } from './lib/hairBase.mjs';
import { cutAtFrame, lowEnds, sideTieFaults } from './lib/hairHem.mjs';
import { gapInside, rootFaults, strandOf, tipsOf } from './lib/hairTied.mjs';

/** 結んだ束の紙の場所（右の束）: [髪型, 層, その層の何枚目] */
const STRANDS = [[10, 'hairTail', 1], [12, 'hairShoulder', 0], [13, 'hairShoulder', 1], [26, 'hairShoulder', 0], [32, 'hairOver', 2]];
test('F93｜うしろ髪 11: 結んだ束は、ゴムのすぐ先で しぼられて 細く、先へ行くほど ふくらむ（根もとが いちばん太いと、垂れ耳・つの に見える）', () => {
  for (const [back, key, i] of STRANDS) assert.deepEqual(rootFaults(strandOf(backFace({ back }), key, i)), [], BACK_NAMES[back]);
});

test('F93｜うしろ髪 12: 結んだ束・編んだ髪の先は、2〜3 の毛先に 分かれる（1つに とがると、つの・きば に見える）', () => {
  for (const [back, key, i] of [...STRANDS, [11, 'hairShoulder', 1], [14, 'hairShoulder', 1], [31, 'hairShoulder', 1], [25, 'hairShoulder', 0]]) {
    const g = backFace({ back }).groups.find((it) => it.key === key);
    const n = tipsOf({ strand: { ...g.shapes[i], d: g.shapes[i].d.match(/^M[^M]*/)[0] }, t: g.t });
    assert.ok(n >= 2 && n <= 3, `${BACK_NAMES[back]}: 毛先が ${n}`);
  }
});

test('F94｜うしろ髪 13: ハーフツインの束は、おろした髪に 重なって 落ちる（間に 背景が すけると、垂れ耳に見える。ぱっつん・オールバック × 輪郭の全部）', () => {
  for (const bangs of [15, 3]) for (const shape of every('shape')) {
    const area = gapInside(faceArt({ ...BASE, back: 32, front: bangs, shape, hat: 0 }));
    assert.ok(area < 0.3, `前髪 ${bangs} × ${SHAPE_NAMES[shape]}: すき間 ${area.toFixed(2)}□`);
  }
});

test('F115｜うしろ髪 14: 服の手前へ下ろした髪の毛先は、枠（アイコン）の 下のはしの ちょうどで 終わらない（中で終わるか、もっと下まで続く。うしろ髪の全部）', () => {
  assert.deepEqual(every('back').filter((back) => cutAtFrame(backFace({ back }))).map((back) => `${BACK_NAMES[back]}: ${Math.max(...lowEnds(backFace({ back })))}`), []);
});

test('F119｜うしろ髪 18: サイドポニーは、耳の 高さで 頭の 横に 結び、束が 顔の 外を あごより 下まで 下りる。結び目は 耳たぶに くっつかない（耳かざりに見える。輪郭 × 耳）', () => {
  for (const shape of every('shape')) for (const ear of every('ear')) assert.deepEqual(sideTieFaults(backFace({ back: 26, shape, ear })), [], `${SHAPE_NAMES[shape]} × 耳 ${ear}`);
});
