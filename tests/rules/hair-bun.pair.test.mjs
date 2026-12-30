// 役割: 頭の上のおだんごの大きさ・頭とのつながり
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, regions } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { hat } from '../../src/core/hats.ts';
import { CAP, RES, every, paper, rehair } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 頭の上のほう（枠の座標 14〜86・上は 舞台に写る -14 から）で、うしろ髪の紙に 接して 囲まれた 背景の穴の 面積。ふちまで つながる 背景は 数えない。TOP_LOW より 下まで 続く物（耳の横・帽子の飾りの内側）は 見ない */
const TOP_BOX = { x: 14, y: -14, span: 72 };
const TOP_LOW = 34;
const HOLE_MAX = 0.3;
const topHoles = (art) => {
  const p = paint(art, RES, TOP_BOX);
  const size = TOP_BOX.span * RES;
  const behind = new Set(p.keys.flatMap((k, i) => (k === 'hairBehind' ? [i] : [])));
  const out = [];
  for (const gap of regions(p.top, size, false, (id) => id < 0)) {
    if (gap.edge || gap.area / RES ** 2 < HOLE_MAX) continue;
    const px = [...gap.pixels()];
    if (Math.max(...px) / size / RES + TOP_BOX.y > TOP_LOW) continue;
    if (px.some((q) => [q - 1, q + 1, q - size, q + size].some((to) => behind.has(p.top[to])))) out.push(gap.area / RES ** 2);
  }
  return out;
};
test('F102｜うしろ髪 21: 頭の上で結ぶ髪（おだんご・ハーフアップ・ゆるおだんご）の 玉と 頭の間に、髪・かぶり物に囲まれた 背景の穴が無い（前髪の全部 × 頭を おおわない かぶり物の全部・輪郭の全部）', () => {
  const bad = [];
  const see = (face) => { for (const area of topHoles(faceArt({ ...BASE, ...face }))) bad.push(`${BACK_NAMES[face.back]} × 前髪 ${face.front} × かぶり物 ${face.hat} × 輪郭 ${face.shape}: 穴 ${area.toFixed(1)}□`); };
  const light = every('hat').filter((k) => !k || hat(k, '#333').hatY === null);
  for (const back of tagged('back', 'oneTopBall')) {
    for (const front of every('front')) for (const kind of light) see({ back, front, hat: kind, shape: 0 });
    for (const shape of every('shape').slice(1)) for (const front of [3, 14, 15]) for (const kind of [0, 7, 8, 11, 19]) see({ back, front, hat: kind, shape });
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('F102｜検査が効いている うしろ髪 21: 玉の下が くびれて、毛先が 頭へ 垂れる おだんごは、つんつん・ヘアバンド・ヘッドホンで 穴が出る', () => {
  const ball = { k: 'e', x: 50, y: 8.2, rx: 13, ry: 5.6, f: '#674835' };
  const loose = [CAP, paper('M46.4 11.8 L53.6 11.8 L64 21 L36 21 Z'), paper('M41 11 L38 13.2 L36.6 15.4 L42.4 12.6 Z'), paper('M59 11 L62 13.2 L63.4 15.4 L57.6 12.6 Z'), ball];
  // つんつんは、玉の ある 髪型では 毛先を 左右へ 分ける。反例は いつもの つんつん（玉の 無い ポニーテールの 前髪）で 作る
  for (const [back, front, kind] of [[10, 14, 0], [34, 3, 19], [34, 3, 11]]) assert.ok(topHoles(rehair(faceArt({ ...BASE, back, front, hat: kind }), { hairBehind: loose })).length > 0, `前髪 ${front} × かぶり物 ${kind}`);
});
