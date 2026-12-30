// 役割: ほかの髪からはなれた、小さな髪の切れはしが無い
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bits.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every } from './lib/hairBase.mjs';
import { lowCloudHair, thinHead } from './lib/hairCloud.mjs';

// ---- ⑮ 髪の 小さな切れはし ----
/** ⑮: 面積を測る格子の細かさ・切れはしと数える面積（枠の升目 □）。BIT_MIN より小さい物は、ふちの丸めの差 */
const BIT_RES = 4;
const BIT_MIN = 0.5;
const BIT_MAX = 6.5;
/**
 * 見えている髪（髪の層の全部）を、8方向で つながる画素の かたまりに分け、小さな切れはし（面積 BIT_MIN 以上・BIT_MAX 未満）を 文で返す（無ければ 空）。
 *   ほかの髪から はなれた 小さな髪は、もみあげ・ひげ・よごれに見える。わざと はなして置く髪（えりあし・しっぽ・おだんご）は、どれも BIT_MAX より ずっと大きい
 *   （いちばん小さいのは、えりあしの 首の横の紙で 10.1。直す前に出ていた切れはしは 0.7〜4.3）
 */
const hairBits = (art) => {
  const p = paint(art, BIT_RES);
  const N = p.size;
  const hair = new Set(art.groups.flatMap((g, i) => (String(g.key).startsWith('hair') ? [i] : [])));
  const seen = new Uint8Array(N * N);
  const out = [];
  for (let s0 = 0; s0 < N * N; s0++) {
    if (seen[s0] || !hair.has(p.top[s0])) continue;
    const stack = [s0];
    seen[s0] = 1;
    let [n, sx, sy] = [0, 0, 0];
    while (stack.length) {
      const i = stack.pop();
      const [x, y] = [i % N, Math.floor(i / N)];
      [n, sx, sy] = [n + 1, sx + x, sy + y];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [xx, yy] = [x + dx, y + dy];
          if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
          const j = yy * N + xx;
          if (!seen[j] && hair.has(p.top[j])) {
            seen[j] = 1;
            stack.push(j);
          }
        }
      }
    }
    const area = n / (BIT_RES * BIT_RES);
    if (area >= BIT_MIN && area < BIT_MAX) out.push(`${area.toFixed(1)}□（${(sx / n / BIT_RES).toFixed(1)}, ${(sy / n / BIT_RES).toFixed(1)}）`);
  }
  return out;
};
/** 反例の小道具: 結ぶ髪型の 頭に沿う面を、耳の まん中より下（高さ 56.9）で まっすぐ切った紙（ひとつ前の形）に置きかえる */
const LOW_SLICK = 'M50 16.5C67 16.5 79.5 28 79.2 43C79.4 49.6 77.8 55.4 73.6 59.4L50 59.4L26.4 59.4C22.2 55.4 20.6 49.6 20.8 43C20.5 28 33 16.5 50 16.5Z';
const lowSlickHair = (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: [{ ...g.shapes[0], d: LOW_SLICK }, ...g.shapes.slice(1)] } : g)) });
test('F124｜⑮ほかの髪から はなれた 小さな髪の切れはしが 見えない（うしろ髪の全部 × 輪郭 × 耳。耳たぶと ほおの すき間・耳の下に、髪が 小さく のぞかない）', () => {
  const bad = [];
  let seen = 0;
  for (const back of every('back')) {
    for (const shape of every('shape')) {
      for (const ear of every('ear')) {
        seen++;
        const bits = hairBits(faceArt({ ...BASE, back, shape, ear, front: 0, hat: 0 }));
        if (bits.length) bad.push(`うしろ髪 ${back} × ${SHAPE_NAMES[shape]}（shape ${shape}）× ear ${ear}: ${bits.join(' / ')}`);
      }
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 1080, `見た顔 ${seen}`);
});

test('F124｜検査が効いている ⑮: 頭に沿う面を 耳の まん中より下で切った 結んだ髪・耳の まん中より下で終わる雲は、あごの細い輪郭で 切れはしが のぞく', () => {
  // ポニーテール・おだんご × ほっそり × 小さい耳: 耳たぶと ほおの間に 4.3 の切れはし
  for (const back of [10, 15]) {
    const tied = thinHead(faceArt({ ...BASE, back, shape: 2, ear: 1, front: 0, hat: 0 }), 2);
    assert.equal(hairBits(lowSlickHair(tied)).length, 2, `back ${back}: ${hairBits(lowSlickHair(tied)).join(' / ')}`);
    assert.deepEqual(hairBits(tied), []);
  }
  // アフロ（ひとつ前の形）× ほっそり × 小さい耳: 左右に 2.7 の切れはし
  const thin = thinHead(faceArt({ ...BASE, back: 18, shape: 2, ear: 1, front: 0, hat: 0 }), 2);
  assert.equal(hairBits(lowCloudHair(thin)).length, 2, hairBits(lowCloudHair(thin)).join(' / '));
  assert.deepEqual(hairBits(thin), []);
});
