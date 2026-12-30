// 役割: パーツ1つの点検（tools/check-part.mjs）の契約テスト。見る顔の選び方に、穴が無いこと
// 入出力: なし（node --test tests/rules/check-part.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ADJUST_PARTS, BASE, countOf, NEUTRAL } from '../../src/core/code.ts';
import { PINNED_HATS, wornFace } from '../../src/core/pairs.ts';
import { partCombos, valueOf } from '../../tools/check-part.mjs';

const COLORS = ['skin', 'hairColor', 'hatColor', 'glassesColor', 'wearColor', 'bg'];
const SHAPES = Object.keys(BASE).filter((part) => !COLORS.includes(part));
const valuesOf = (part) => (ADJUST_PARTS.includes(part) ? [0, NEUTRAL, countOf(part) - 1] : Array.from({ length: countOf(part) }, (_, i) => i));
const HAIR = ['front', 'back', 'hat'];
/** 片方の髪が無いと描かれない物（サイドだけ）・髪が無いと描かれない物（髪かざり）・ふつうの物・つまみ */
const SAMPLES = [['hat', 4], ...PINNED_HATS.map((hat) => ['hat', hat]), ['hat', 0], ['front', 0], ['front', 23], ['back', 0], ['back', 24], ['back', 18], ['glasses', 6], ['eyeY', 0]];
/** 選んだとおりに描かれる、髪とかぶり物の組の全部 */
const SETS = valuesOf('front').flatMap((front) => valuesOf('back').flatMap((back) => valuesOf('hat').map((hat) => ({ front, back, hat })))).filter((set) => {
  const real = wornFace({ ...BASE, ...set });
  return HAIR.every((part) => real[part] === set[part]);
});

test('見る顔には、調べるパーツが必ず描かれている。ほかのパーツの、どの2つの値の組も1度は出る（一緒に描ける髪・かぶり物が1つでもある、3つの重なりを全部見る）', () => {
  for (const [part, value] of SAMPLES) {
    const faces = partCombos(part, value).map(({ face }) => face);
    assert.ok(faces.every((face) => wornFace(face)[part] === value), `${part} ${value}: 描かれない顔が入っている`);
    const seen = new Set();
    const others = SHAPES.filter((p) => p !== part);
    for (const face of faces) {
      const real = wornFace(face);
      for (let i = 0; i < others.length; i++) for (let j = i + 1; j < others.length; j++) seen.add(`${i} ${real[others[i]]} ${j} ${real[others[j]]}`);
    }
    const able = new Set(SETS.filter((set) => !HAIR.includes(part) || set[part] === value).flatMap((set) => HAIR.flatMap((p) => HAIR.map((q) => `${p} ${set[p]} ${q} ${set[q]}`))));
    const can = (p, a, q, b) => {
      const hair = [[p, a], [q, b]].filter(([name]) => HAIR.includes(name));
      if (!hair.length) return true;
      const [[p1, a1], [q1, b1]] = [hair[0], hair.at(-1)];
      return able.has(`${p1} ${a1} ${q1} ${b1}`);
    };
    const lost = [];
    for (let i = 0; i < others.length; i++) for (let j = i + 1; j < others.length; j++) for (const a of valuesOf(others[i])) for (const b of valuesOf(others[j])) {
      if (can(others[i], a, others[j], b) && !seen.has(`${i} ${a} ${j} ${b}`)) lost.push(`${others[i]} ${a} × ${others[j]} ${b}`);
    }
    assert.deepEqual(lost.slice(0, 5), [], `${part} ${value}: 見ていない組 ${lost.length}`);
  }
});

test('引数: まちがいを、別のパーツの点検として流さない', () => {
  assert.deepEqual(valueOf(['front', '3']), { part: 'front', value: 3 });
  assert.deepEqual(valueOf(['front']), { part: 'front', value: countOf('front') - 1 });
  for (const args of [[], ['front', ''], ['front', '1e1'], ['front', '-1'], ['front', '3', '36'], ['front', '1.5'], ['front', String(countOf('front'))], ['fronts', '1'], ['toString', '1']]) assert.ok(valueOf(args).error, args.join(' '));
});
