// 役割: ほおの輪郭に、横の髪が角を作らない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-inner-cheek.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every } from './lib/hairBase.mjs';
import { checkCheekTurn, cheekTurn } from './lib/hairCheek.mjs';
import { CHEEK_TURN_MAX } from './lib/hairInner.mjs';
import { swapJoin } from './lib/hairSeat.mjs';

test('F65｜前髪X: ほおの輪郭に、横の髪が 作る 角が 無い（前髪の全部 × ボブ × 輪郭の全部 ＋ ぱっつん・マッシュ・アップバング × 横をおろした うしろ髪の全部 × 輪郭の全部。姫カットは のぞく）〔輪郭を 3 つに分けた 1 つめ〕', () => checkCheekTurn(every('shape').filter((_, i) => i % 3 === 0)));

/** 直す前の つなぎ（ぱっつん × ボブ）: 内の線が、どの輪郭でも 同じ たての線で 下りる */
const STRAIGHT_JOIN = 'M79.2 36 L79.2 43 C80.38 53.92 80.42 64.49 78.39 72.63 C76.6 71.63 72.9 66 71.9 56 C71.9 53 71.9 50 71.55 46.6 C73 42 76 38 79.2 36 Z';
test('F65｜検査が効いている 前髪X: 内の線が まっすぐ 下りる つなぎ（直す前の形）は、どの輪郭でも 出る（ほおの広い輪郭では 1.5 倍より 大きい）。今の形に 戻すと 消える', () => {
  const straight = (art) => swapJoin(art, STRAIGHT_JOIN);
  for (const shape of every('shape')) {
    const art = faceArt({ ...BASE, front: 3, back: 3, shape });
    const [was, now] = [cheekTurn(straight(art)), cheekTurn(art)];
    assert.ok(was > CHEEK_TURN_MAX * ([3, 8, 9].includes(shape) ? 1.5 : 1), `${SHAPE_NAMES[shape]}（直す前の形）: ${was}`);
    assert.ok(now < CHEEK_TURN_MAX / 2, `${SHAPE_NAMES[shape]}（今の形）: ${now}`);
  }
});
