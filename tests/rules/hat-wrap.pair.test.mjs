// 役割: 巻く物・はさむ物（カチューシャ・ヘッドホン・はちまき・ヘアバンド）の、頭への付き方
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-wrap.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { RES, every } from './lib/hairBase.mjs';
import { wearing } from './lib/hairHatSide.mjs';

/** 耳当てが めがねの紙（左右の それぞれ）に重なってよい面積の上限（枠の座標の平方）。つるの先が 耳当ての下に入る分だけ */
const CUP_ON_GLASSES = 4;
const cupOnGlasses = (art) => {
  const p = paint(art, RES);
  const cup = p.masks[p.keys.indexOf('hat')];
  let worst = 0;
  for (const key of ['glassesR', 'glassesL']) {
    const lens = p.masks[p.keys.indexOf(key)];
    let n = 0;
    for (let i = 0; i < cup.length; i++) if (cup[i] && lens[i]) n++;
    worst = Math.max(worst, n / (RES * RES));
  }
  return worst;
};
test('F178｜帽⑪ヘッドホンの耳当ては、めがねの ふち・レンズを かくさない（めがねの全部 × 輪郭の全部 × 髪の無い頭・坊主・髪のある頭。頭の大きさに縮めても、耳当ては 顔の外のはしに付く）', () => {
  const bad = [];
  for (const glasses of every('glasses')) {
    if (glasses === 0) continue;
    for (const shape of every('shape')) for (const front of [0, 1, 8]) {
      const area = cupOnGlasses(faceArt({ ...BASE, hat: 11, glasses, shape, front, back: 0 }));
      if (area > CUP_ON_GLASSES) bad.push(`めがね ${glasses} × ${SHAPE_NAMES[shape]} × 前髪 ${front}: 耳当てが めがねに ${area}□ 重なる`);
    }
  }
  assert.deepEqual(bad, []);
  // 検査が効いている: 耳当てを 内へ寄せた板（ここで作った 変わらない形）は、めがねの外のふちを かくす
  const board = (x) => ({ k: 'p', d: `M${x} 44 H${x + 8} V62 H${x} Z`, f: '#888888' });
  assert.ok(cupOnGlasses(wearing(faceArt({ ...BASE, hat: 11, glasses: 8, front: 0, back: 0 }), [board(26), board(66)])) > CUP_ON_GLASSES);
});
