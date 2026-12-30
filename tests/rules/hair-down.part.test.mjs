// 役割: 横をおろした髪の、耳の高さのつながりと外のふち
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-down.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES, coversEars } from '../../src/core/hairBack.ts';
import { backFace, every } from './lib/hairBase.mjs';
import { RIM_TOP, TONE_MAX, rimIn, toneStep } from './lib/hairSeat.mjs';

const DOWN_KINDS = every('back').filter((back) => coversEars(back) && back !== 23);
test('F59｜うしろ髪 23: 横をおろした髪は、耳の高さで 前髪の横と 1つながりに見える（つなぎの紙の先が、ちがう色の束の上に 短い丸い先として 残らない。耳をかくす うしろ髪の全部 × ぱっつん・前髪なし × 輪郭の全部）', () => {
  const bad = [];
  for (const back of DOWN_KINDS) for (const front of [0, 3]) for (const shape of every('shape')) {
    const step = toneStep(faceArt({ ...BASE, back, front, shape }));
    if (step > TONE_MAX) bad.push(`${BACK_NAMES[back]} × 前髪 ${front} × ${SHAPE_NAMES[shape]}: ${step.toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
});

/** 横の髪（hairOver）の いちばん上が、前髪の輪郭より どれだけ 内にあるか（枠の座標。右側）。内に かくれた所から 始めないと、頭の横の とちゅうに 小さな角が出る */
const RIM_IN = 0.3;
test('F125｜うしろ髪 24: 横をおろした髪の 外のふちは、前髪の下から 頭の丸みに沿って 出てくる（頭の横に 角を作らない。耳をかくす うしろ髪の全部）', () => {
  // ハーフツインは、頭の横へ落ちる束が 手前にあるので のぞく（形は ミディアムと 同じ）
  for (const back of [...DOWN_KINDS, 23].filter((k) => k !== 32)) {
    const { top, inside } = rimIn(backFace({ back }));
    assert.ok(top < RIM_TOP && inside > RIM_IN, `${BACK_NAMES[back]}: 高さ ${top}・内へ ${inside}`);
  }
});
