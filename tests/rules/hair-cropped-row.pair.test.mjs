// 役割: ソフトモヒカンの毛先の列の広さ・姫カットの切り口の下の肌・刈った横の髪の色（帽子の下でも同じ）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cropped-row.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { shaved as M25_shaved } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { every } from './lib/hairBase.mjs';

/** 深くかぶる帽子（前髪の上を かくす かぶり物のうち、はちまき を のぞく） */
const M25_DEEP = [1, 2, 3, 4, 5, 6, 13, 14, 16, 17, 18];
const M25_group = (art, key) => art.groups.find((g) => g.key === key);
const M25_fills = (art, key) => (M25_group(art, key)?.shapes ?? []).map((sh) => sh.f);
test('F207・F208｜帽×短い髪①: 深い帽子を かぶっても、ツーブロック・ソフトモヒカンの 横の髪の 色は 帽子なしと 同じ（かぶった時だけ 髪が うすく なって 坊主と 同じ絵に ならない・ふつうの もみあげに 替わって 髪が のびない）。頭に貼った 髪の面の 形と 帽子の 置き方は 坊主と 同じ。深い帽子の全部 × 輪郭の全部', () => {
  for (const front of [25, 30]) for (const shape of every('shape')) {
    const bare = M25_fills(faceArt({ ...BASE, front, back: 0, shape }), 'hairShaved');
    assert.equal(bare.length, 1, `前髪 ${front} の 帽子なしの 横の面`);
    for (const kind of M25_DEEP) {
      const [art, crop] = [front, 1].map((f) => faceArt({ ...BASE, hat: kind, front: f, back: 0, shape }));
      const at = `${HAT_NAMES[kind]} × 前髪 ${front} × 輪郭 ${shape}`;
      assert.deepEqual(M25_fills(art, 'hairShaved'), bare, `${at}: 横の髪の色が 帽子なしと ちがう`);
      assert.notDeepEqual(M25_fills(art, 'hairShaved'), M25_fills(crop, 'hairShaved'), `${at}: 坊主と 同じ色`);
      assert.deepEqual(M25_group(art, 'hairShaved').shapes.map((sh) => sh.d), M25_group(crop, 'hairShaved').shapes.map((sh) => sh.d), `${at}: 髪の面の形が 坊主と ちがう`);
      assert.equal(M25_group(art, 'hat').t, M25_group(crop, 'hat').t, `${at}: 帽子の 置き方が 坊主と ちがう`);
      assert.equal(M25_group(art, 'hairFront'), undefined, `${at}: 帽子の下に 前髪の 土台が 残っている`);
    }
  }
});

test('F207・F208｜検査が効いている 帽×短い髪①: 坊主の色の 刈った面（直す前）は、帽子なしの 横の色と ちがう。その髪の 横の色に した面は 同じ', () => {
  for (const front of [25, 30]) {
    const art = faceArt({ ...BASE, front, back: 0 });
    const [skin, hair, bare] = [M25_fills(art, 'head')[0], M25_fills(art, 'hairFront')[0], M25_fills(art, 'hairShaved')[0]];
    assert.notEqual(M25_shaved(1, skin, hair)[0].f, bare, `前髪 ${front}: 直す前`);
    assert.equal(M25_shaved(1, skin, hair, front)[0].f, bare, `前髪 ${front}: 今`);
  }
});
