// 役割: 深くかぶる帽子の下の前髪（あき・細い帯・横のとび出し）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-front.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { RES, applyT } from './lib/hairBase.mjs';
import { splitHole, wearing } from './lib/hairHatSide.mjs';

/** うしろ向きキャップの あきの まん中（帽子の座標）に 見えている層の名前 */
const inHole = (whole) => {
  const art = splitHole(whole);
  const p = paint(art, RES);
  const g = art.groups.find((x) => x.key === 'hat');
  // あきの まん中は、山の下のはしから 6 上（髪の無い頭では、山が 深い形になる）
  const low = Math.max(...pathPoints(g.shapes[0].d).flat().map(([, v]) => v));
  const [x, y] = applyT(g.t, [50, low - 6]);
  return p.keys[p.top[Math.round(y * RES) * p.size + Math.round(x * RES)]];
};
test('F156｜帽⑤うしろ向きキャップの あきは 穴（中に 下の前髪・肌が見える）。前髪は、あきの中でも 途中で切れない', () => {
  for (const front of [3, 9, 11, 29]) assert.match(inHole(faceArt({ ...BASE, hat: 18, front, back: 0 })), /^hairF/, `前髪 ${front}`);
  for (const front of [0, 1]) assert.match(inHole(faceArt({ ...BASE, hat: 18, front, back: 0 })), /^(head|hairShaved)$/, `前髪 ${front}`);
  // ツーブロック・ソフトモヒカンは、頭の上に 髪が ある。帽子は 頭の大きさでも、あきの中は 髪の色（肌が のぞくと 髪の無い頭に 見える）
  for (const front of [25, 30]) assert.equal(inHole(faceArt({ ...BASE, hat: 18, front, back: 0 })), 'hairFilled', `前髪 ${front}`);
  // 検査が効いている: 同じ回りの輪を重ねても 穴に ならない・こい色で ぬった半円は 帽子に見える
  const dome = 'M20 36 C20 20 32 12 50 12 C68 12 80 20 80 36 Z';
  const loop = { same: 'M41.6 35.2 C41.8 31.6 45.2 29.4 50 29.4 C54.8 29.4 58.2 31.6 58.4 35.2 Z', turned: 'M41.6 35.2 L58.4 35.2 C58.2 31.6 54.8 29.4 50 29.4 C45.2 29.4 41.8 31.6 41.6 35.2 Z' };
  const cap = (ring) => wearing(faceArt({ ...BASE, hat: 18, front: 0, back: 0 }), [{ k: 'p', d: `${dome} ${ring}`, f: '#888888' }]);
  assert.equal(inHole(cap(loop.same)), 'hat');
  assert.equal(inHole(cap(loop.turned)), 'head');
});
