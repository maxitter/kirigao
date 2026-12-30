// 役割: 「形の決まり」の契約テスト。無精ひげの短い毛 × 口の組。土台の外に 浮かない・はみ出さない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-stubble-loose.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { beardFace, HAIR_INK } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';
import { STUBBLES } from './lib/face-tags.mjs';

/** 短い毛のうち、1本の全体が 土台の紙に おさまっていない物（浮いた毛・ふちから はみ出した毛）の数。土台 = 図形の1つめ・毛 = 線の図形 */
function looseHairs(shapes) {
  const edges = pathPoints(shapes[0].d, 24).flatMap((line) => line.map((b, i) => [...line.at(i - 1), ...b])).filter((e) => e[1] !== e[3]);
  const inside = (x, y) => {
    let n = 0;
    for (const e of edges) if (e[1] <= y !== e[3] <= y && x < e[0] + ((e[2] - e[0]) * (y - e[1])) / (e[3] - e[1])) n += e[3] > e[1] ? 1 : -1;
    return n !== 0;
  };
  return shapes.filter((s) => s.s && s.d).flatMap((s) => [...s.d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)]).filter(([, x, y]) => !HAIR_INK.every(([dx, dy]) => inside(+x + dx, +y + dy))).length;
}

test('ひげ⑧無精ひげ（うすい・こい・口のまわりだけ）は、短い毛を 土台の外に 浮かせない・はみ出させない（口ひげの上・口の横・口と口ひげの間の 短い線が、鼻毛・牙・ごみに見えない）［F294］', () => {
  const bad = [];
  for (const kind of STUBBLES) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const shapes = beardFace({ beard: kind, shape, mouth, mouthSize }).groups.find((g) => g.key === 'beard').shapes;
    const n = looseHairs(shapes);
    if (n) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: ${n} 本`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑧: 土台の外の 短い毛は 出る［F294］', () => {
  const base = { k: 'p', d: 'M44 70 H56 V78 H44 Z', f: '#d9c2a5' };
  const hairs = (x) => ({ k: 'p', d: `M50 74l0.1 0.45M${x} 74l0.1 0.45`, s: '#8a6547', w: 0.4 });
  assert.equal(looseHairs([base, hairs(58)]), 1);
  assert.equal(looseHairs([base, hairs(55)]), 0);
  // 下のふちに かかって はみ出した毛（根もとは 土台の上）
  assert.equal(looseHairs([base, { k: 'p', d: 'M50 77.8l0.1 0.45', s: '#8a6547', w: 0.4 }]), 1);
});
