// 役割: ボブ・ロング・ゆる巻き・アフロの、すそとふち
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bob.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { backFace, every, plainFace } from './lib/hairBase.mjs';
import { DOUBLE_EDGE, HEM_STEP, HEM_UNDER, afroOrPerm, arcsOf, curlFaults, curlLines, doubleEdge, hemStep, seamSide, underSide } from './lib/hairHem.mjs';
import { FLAT_TIP, bluntness, hemInside, lowOf } from './lib/hairSeat.mjs';
import { tagged } from './lib/hairTags.mjs';

test('F111｜うしろ髪 8: ボブ（ショートボブ・ボブ・切りっぱなしボブ）の切り口は、横から うしろまで 1本の線（横の髪の下に、うしろの紙が 細い すじで のぞかない）', () => {
  for (const back of tagged('back', 'oneCut')) assert.ok(doubleEdge(plainFace({ back })) <= DOUBLE_EDGE, `${BACK_NAMES[back]}: ${doubleEdge(plainFace({ back }))}`);
});

test('F111｜うしろ髪 15: ボブの すそは、横の髪の下に うしろの髪が のぞかない（内巻きの 巻いた毛先が いちばん下）。切り口は 横と うしろで 1本に つながる（輪郭の全部）', () => {
  const bad = [];
  for (const shape of every('shape')) {
    for (const back of tagged('back', 'bob')) if (underSide(backFace({ back, shape })) > HEM_UNDER) bad.push(`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}: うしろの髪が はば ${underSide(backFace({ back, shape }))} のぞく`);
    for (const back of tagged('back', 'cutBob')) if (hemStep(backFace({ back, shape })) > HEM_STEP) bad.push(`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}: すその段 ${hemStep(backFace({ back, shape }))}`);
  }
  assert.deepEqual(bad, []);
});

test('F117｜うしろ髪 16: レイヤーロングの段の外に、うしろの紙が 細いすじで のぞかない', () => {
  for (const shape of every('shape')) assert.ok(seamSide(backFace({ back: 30, shape })) < 1, `${SHAPE_NAMES[shape]}: ${seamSide(backFace({ back: 30, shape })).toFixed(1)}□`);
});

test('F121｜うしろ髪 19: アフロ・パーマの 山は 大きさが ふぞろい（同じ山の 連なりは、花びら・ちぎりパンに見える）。パーマは 1巻きずつ うずが 見える・アフロは 細かい縮れが ひとまわり大きな 1つの丸に まとまり、うずは 見えない（名前を かくしても 見分けられる）', () => {
  const [afroArt, permArt] = [backFace({ back: 18 }), backFace({ back: 19 })];
  const hill = (art) => art.groups.find((g) => g.key === 'hairBehind').shapes;
  for (const sh of hill(afroArt)) assert.deepEqual(curlFaults(arcsOf(sh.d), 1), []);
  assert.deepEqual(afroOrPerm(afroArt, permArt), []);
  assert.deepEqual(curlFaults(hill(permArt).filter((sh) => sh.k === 'e').map((sh) => sh.rx), curlLines(permArt)), []);
});

test('F111｜うしろ髪 25: ショートボブの すその内がわに、うしろの濃い紙が 小さな三角で のぞかない（輪郭の全部）', () => {
  for (const shape of every('shape')) assert.ok(hemInside(backFace({ back: 2, shape })) < 0.5, `${SHAPE_NAMES[shape]}: ${hemInside(backFace({ back: 2, shape })).toFixed(1)}□`);
});

test('F116｜うしろ髪 26: ゆる巻きの 毛先は、細くなって 巻く（下のはしが 平らな くつ下の つま先に しない）。ロングウェーブの 毛先は、アイコンの枠より 下で終わる（枠のはしの すぐ上で くびれて 丸い 指先に しない）', () => {
  const pieces = (back) => backFace({ back }).groups.find((it) => it.key === 'hairOver');
  const [curl, wavy] = [pieces(9), pieces(8)];
  for (const sh of curl.shapes) assert.ok(bluntness(sh, curl.t) < FLAT_TIP, `ゆる巻き: 平らな はば ${bluntness(sh, curl.t)}`);
  for (const sh of wavy.shapes) assert.ok(lowOf(sh, wavy.t) > 108, `ロングウェーブ: ${lowOf(sh, wavy.t)}`);
});
