// 役割: つんつん・とかし上げた髪・巻き毛の、毛束の形
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-lock.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check as auditFace } from '../../src/audit/audit.ts';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { TONE_L, every } from './lib/hairBase.mjs';

// ---- 前髪Y（つづき）再点検 5 回目: つんつんの はみ出し・根もと、とかし上げた髪の 角と 筋、毛先、うず
/** つんつんの 毛束が 髪の輪郭の外へ 出ない（決まり V6 を、細かい格子〔1単位 4画素〕で見る。粗い格子では 見のがす） */
const spikyOut = (face, extra) => {
  const art = faceArt({ ...BASE, front: 14, ...face });
  const put = extra ? { ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [...g.shapes, extra] } : g)) } : art;
  return auditFace(put, paint(put, 4)).filter((v) => v.rule === 'V6').length;
};
test('F37｜前髪Y⑩つんつん × ボブ・ロングウェーブ・ソバージュ・うしろ髪なし × 帽子の全部で、毛束が 髪の輪郭の外へ 出ない（決まり V6・細かい格子）', () => {
  const bad = [0, 3, 8, 35].flatMap((back) => every('hat').map((hatKind) => [back, hatKind])).filter(([back, hatKind]) => spikyOut({ back, hat: hatKind }));
  assert.deepEqual(bad.map(([back, hatKind]) => `${BACK_NAMES[back]} × ${HAT_NAMES[hatKind]}`), []);
  // 反例: 毛先と 毛先の間の 谷へ はみ出す 毛束
  assert.ok(spikyOut({ back: 3 }, { k: 'p', d: 'M76 15 L82 17 L80 24 L74 26 Z', f: TONE_L }) > 0);
});
