// 役割: パーカーと肩にかかる髪の間の、小さな背景の穴は、記録した組だけ
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-shoulder-hood.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { every } from './lib/hairBase.mjs';
import { HOOD_WEAR, notches } from './lib/hairShoulder.mjs';

/**
 * パーカー（利用者が 見本から 選んだ形 = 肩に 低く たれる 布）で 残る 小さな 穴（うしろ髪 × 輪郭 → HOOD_FRONTS の 前髪ごとの 穴の数）。
 *   輪の 上のはし・布の 肩が、髪の すそ・束の 高さに 来る 組で、髪・輪・布の ふちの 間に 0.2 〜 1.2□ の 背景が 囲まれる。
 *   輪の 影の 中に あり、スマホの 画素の 細かさ（枠の 1 = 11 画素）で 描いても 見えない。形を 変えて うめる（布を 上げる）と、
 *   背景が 最大 31.5□ 布に 変わり、髪の上に 布が 最大 24□ のる＝ 見えない 物の 直しで 見える 所が こわれるので、直さない。
 *   サイドポニーの 3 組は 服に よらず 出る（束の 先と 肩の 間）。組も 数も、増えても 減っても 落ちる
 */
const HOOD_NOTCHES = {
  'えりあし × おもなが': [2, 2, 2, 2],
  '内巻きボブ × ふっくら': [2, 2, 2, 2],
  '外ハネ × おもなが': [2, 2, 2, 2],
  'おさげ × ほっそり': [2, 2, 2, 2],
  'おさげ × 逆三角': [2, 2, 2, 2],
  'おさげ × しもぶくれ': [2, 2, 2, 2],
  '三つ編み × ほっそり': [2, 2, 2, 2],
  '三つ編み × 逆三角': [2, 2, 2, 2],
  '三つ編み × おもなが': [2, 2, 2, 2],
  '三つ編み × しもぶくれ': [2, 2, 2, 2],
  '編みおろし × ほっそり': [1, 1, 1, 1],
  '編みおろし × 逆三角': [1, 1, 1, 1],
  '編みおろし × おもなが': [1, 1, 1, 1],
  '前下がりボブ × たまご': [2, 2, 2, 2],
  '前下がりボブ × しかく': [4, 4, 4, 4],
  'サイドポニー × ほっそり': [1, 1, 1, 1],
  'サイドポニー × 逆三角': [1, 1, 1, 1],
  'サイドポニー × おもなが': [1, 1, 1, 1],
};
/** 穴を 見る 前髪（なし・ぱっつん・短いぱっつん・センター分け） */
const HOOD_FRONTS = [0, 3, 4, 8];
test('F137｜うしろ髪 37b: パーカーでは、小さな 背景の穴は、記録した 組と 前髪ごとの 数だけ（うしろ髪の全部 × 輪郭の全部 × 前髪 なし・ぱっつん・短いぱっつん・センター分け）', () => {
  const seen = {};
  for (const back of every('back')) {
    for (const shape of every('shape')) {
      // 前髪ごとに 数える（まとめると、1 つの 前髪だけ 増えた・減ったのを 見のがす）
      const each = HOOD_FRONTS.map((front) => notches(faceArt({ ...BASE, front, back, shape, wear: HOOD_WEAR })).length);
      if (each.some((n) => n > 0)) seen[`${BACK_NAMES[back]} × ${SHAPE_NAMES[shape]}`] = each;
    }
  }
  assert.deepEqual(seen, HOOD_NOTCHES);
});
