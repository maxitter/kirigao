// 役割: 肩にかかる髪のすそのすき間・おだんごの大きさ・毛束の線
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-shoulder.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { flip } from '../../src/core/geom.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { every, paper, rehair } from './lib/hairBase.mjs';
import { HOOD_WEAR, notches } from './lib/hairShoulder.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 肩に かかる 長さの うしろ髪（ひとつ結びは、束と うなじの間も 髪で うまる） */
const ON_SHOULDER = tagged('back', 'onShoulder');
test('F136｜うしろ髪 37: 肩に かかる髪の すそと 肩の間に、小さな 背景の穴が 無い（輪郭の全部 × パーカーを のぞく 服の全部）', () => {
  const bad = [];
  for (const back of ON_SHOULDER) for (const shape of every('shape')) for (const wear of every('wear')) {
    if (wear === HOOD_WEAR) continue; // パーカーは 下の「うしろ髪 37b」が、うしろ髪の全部で 見る
    for (const a of notches(faceArt({ ...BASE, front: 3, back, shape, wear }))) bad.push(`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]} × 服 ${wear}: ${a.toFixed(2)}□`);
  }
  assert.deepEqual(bad, []);
  // 反例: うしろの髪の すそが、横の髪の 角の 内がわで 先に 終わる ボブ
  const side = 'C79.4 55 80.8 68 77 77 C74.4 78.4 71.6 79.2 68.4 79.6 C70.6 70 69.4 56 69.4 44 L77 33 C78.6 36.4 79.2 40 79.2 43 Z';
  const pairUp = (d) => `${d} ${flip(d)}`;
  const short = { hairBehind: [paper('M50 16.5 C67 16.5 79.5 28 79.2 43 C79.2 55 79.8 67.6 76.4 76 C68 79.6 58 80 50 80 C42 80 32 79.6 23.6 76 C20.2 67.6 20.8 55 20.8 43 C20.5 28 33 16.5 50 16.5 Z')], hairOver: [paper(pairUp(`M79.2 43 ${side}`))] };
  assert.ok(notches(rehair(faceArt({ ...BASE, front: 3, back: 3, shape: 0 }), short)).length > 0, '反例: すその穴');
});
