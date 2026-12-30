// 役割: 「形の決まり」の契約テスト。まゆ × 目の組。つまみをどう動かしても、まゆが目に重ならない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-brow-eye.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { HEAD_T } from '../../src/core/base.ts';
import { BASE, countOf } from '../../src/core/code.ts';
import { EYE_S, layout } from '../../src/core/draw.ts';
import { brow as browOf, eye } from '../../src/core/features.ts';
import { INK } from '../../src/core/palette.ts';
import { every } from './lib/face-paint.mjs';

/** 目と まゆの紙が 重なる画素の数（頭の座標から枠へ写して、1単位 8 画素） */
const LID_BOX = { x: 45, y: 25, span: 35 };
const placed = (dx, y, rot, s) => `${HEAD_T} translate(${50 + dx} ${y}) rotate(${rot}) scale(${s})`;

const browHit = (face, rise) => {
  const L = layout({ ...BASE, ...face });
  const lids = raster(eye(face.eye).r, placed(L.eyeDx, L.eyeY, L.eyeRot, L.eyeS * EYE_S), 8, LID_BOX);
  const over = raster(browOf(face.brow, INK), placed(L.browDx, rise === undefined ? L.browY : L.eyeY + rise, L.browRot, 1), 8, LID_BOX);
  return lids.reduce((n, v, q) => n + (v && over[q] ? 1 : 0), 0);
};

test('顔⑨まゆは、つまみを どう動かしても 目（まぶた・まつ毛）に重ならない。まん中の値の高さは 変えない。つまみを下げると 下がる（目の全部 × まゆの全部）［F249］', () => {
  let n = 0;
  for (const kind of every('eye')) for (const brow of every('brow').slice(1)) {
    const mid = layout({ ...BASE, eye: kind, brow });
    assert.ok(Math.abs(mid.browY - mid.eyeY + 6.4) < 1e-9, `まん中の値の まゆの高さが変わった: 目 ${kind}・まゆ ${brow}`);
    // 1目盛りずつ、必ず下がる
    const falls = [3, 4, 5, 6].map((browY) => layout({ ...BASE, eye: kind, brow, browY }).browY);
    assert.ok(falls.every((y, i) => !i || y > falls[i - 1] + 0.1), `つまみが 効かない: 目 ${kind}・まゆ ${brow}（${falls.map((y) => y.toFixed(2)).join(' ')}）`);
    for (const [eyeTilt, browTilt] of [[3, 3], [0, 3], [6, 3], [3, 0], [3, 6]]) {
      const face = { eye: kind, brow, eyeSize: 6, browY: 6, eyeTilt, browTilt };
      assert.equal(browHit(face), 0, `まゆが 目に重なる: ${JSON.stringify(face)}`);
      n++;
    }
  }
  assert.equal(n, countOf('eye') * (countOf('brow') - 1) * 5);
  // 検査が効いている: 限りの無い高さ（まん中から つまみ 3 目盛り分 下）に置くと、まつ毛のある目に重なる
  assert.ok(browHit({ eye: 18, brow: 9, eyeSize: 6, browY: 6, eyeTilt: 3, browTilt: 3 }, -6.4 + 2.4) > 6);
});
