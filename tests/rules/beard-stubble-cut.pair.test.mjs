// 役割: 「形の決まり」の契約テスト。無精ひげの短い毛 × 口の組。あごの線・顔のふちで 切れない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-stubble-cut.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chinY, headPath, SHAPE_NAMES } from '../../src/core/base.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { HAIR_INK, stubbleOf } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';
import { STUBBLES } from './lib/face-tags.mjs';

/** 短い毛のうち、顔の紙（頭の形）で 切り抜かれる物の数（毛の絵の具がのる所 HAIR_INK の どこかが 頭の外）。毛と 頭の形は、同じ 頭の座標 */
function clippedHairs(shapes, shape) {
  const edges = pathPoints(headPath(shape), 24).flatMap((line) => line.map((b, i) => [...line.at(i - 1), ...b])).filter((e) => e[1] !== e[3]);
  const inside = (x, y) => {
    let n = 0;
    for (const e of edges) if (e[1] <= y !== e[3] <= y && x < e[0] + ((e[2] - e[0]) * (y - e[1])) / (e[3] - e[1])) n += e[3] > e[1] ? 1 : -1;
    return n !== 0;
  };
  return shapes.filter((s) => s.s && s.d).flatMap((s) => [...s.d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)]).filter(([, x, y]) => !HAIR_INK.every(([dx, dy]) => inside(+x + dx, +y + dy))).length;
}

test('ひげ⑬無精ひげの 短い毛は、あごの線・顔のふちで 切れない（切れた毛の 残りが、ふちに 点になって 並ばない。無精ひげ 3 種 × 輪郭の全部 × 口の全部 × 口の大きさの端）［F304］', () => {
  const bad = [];
  for (const kind of STUBBLES) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const n = clippedHairs(stubbleOf({ beard: kind, shape, mouth, mouthSize }), shape);
    if (n) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: ${n} 本`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑬: あごの線に またがる毛は 出る［F304］', () => {
  const shapes = stubbleOf({ beard: 1, shape: 4 });
  assert.equal(clippedHairs(shapes, 4), 0);
  const c = chinY(4);
  const cut = shapes.map((sh) => (sh.s && sh.d ? { ...sh, d: `${sh.d}M50 ${c - 0.2}l0.1 0.45` } : sh));
  assert.equal(clippedHairs(cut, 4), 1);
});
