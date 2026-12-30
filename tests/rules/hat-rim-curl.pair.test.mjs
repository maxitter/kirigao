// 役割: しまった巻き毛とおろした髪・学生帽のつばのつや
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-rim-curl.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import * as HAT8 from '../../src/audit/hatRules.ts';
import { coversEars } from '../../src/core/hairBack.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { every } from './lib/hairBase.mjs';
import { HAT8_art, HAT8_at, HAT8_plus, HAT8_split } from './lib/hairRim.mjs';

const HAT8_lum = (hex) => [0.299, 0.587, 0.114].reduce((sum, k, i) => sum + k * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16), 0);
/** まっすぐな髪が 顔の横に 下りている うしろ髪（耳を かくす髪・耳に かけた 長い髪。巻いた うしろ髪は のぞく） */
const HAT8_DOWN = every('back').filter((k) => (coversEars(k) || [21, 22, 25].includes(k)) && ![18, 19].includes(k));
test('F199｜帽×髪⑯くるくるを しまった組で、まっすぐな うしろ髪が 顔の横に 下りているときは、巻き毛の 小さい房を 貼らない（ほかの前髪と 同じ 横の髪）。横に 下りる髪が 無い・巻いた うしろ髪の ときは 巻き毛の もみあげ', () => {
  const bad = [];
  assert.ok(HAT8_DOWN.length >= 15);
  for (const hat of HAT8.COVERS) {
    for (const back of HAT8_DOWN) { const why = HAT8.sideFault(HAT8_art(hat, 18, back), HAT8_art(hat, 2, back)); if (why) bad.push(`${HAT8_at(hat, 18, back, 0)}: ${why}`); }
    // 横の髪の図形（巻き毛は 土台の層に 描く）が ある
    for (const back of [0, 19]) assert.ok(HAT8_art(hat, 18, back).groups.some((g) => g.key === 'hairFront'), HAT8_at(hat, 18, back, 0));
    assert.ok(HAT8.sideFault(HAT8_art(hat, 18, 0), HAT8_art(hat, 2, 0)), `${HAT_NAMES[hat]}: うしろ髪なしの 巻き毛`);
  }
  assert.deepEqual(bad, []);
});

test('F199｜検査が効いている 帽×髪⑯: まっすぐな髪の 上に 巻き毛の 玉を 足すと 出る', () => {
  const art = HAT8_art(2, 2, 6);
  assert.equal(HAT8.sideFault(art, art), null);
  assert.ok(HAT8.sideFault(HAT8_plus(art, 'hairFront', 'M27 46 A3 3 0 1 1 33 46 A3 3 0 1 1 27 46 Z'), art));
});

/** 学生帽の つばの 下のふち（2 の 中）に、すぐ下の 髪と はっきり ちがう 明るさの 所が あるか: 縦の線ごとの いちばん大きい 差の、いちばん 小さい所（まん中から 18 の間・つばの下が 髪の所だけ） */
const HAT8_EDGE = 40;
const HAT8_visor = (art) => {
  const q = HAT8_split(art);
  const p = paint(q, 8);
  const lum = q.groups.map((g) => HAT8_lum(g.shapes[0].f ?? g.shapes[0].s));
  let least = Infinity;
  for (let x = 32 * 8; x < 68 * 8; x++) {
    let y = 56 * 8;
    while (q.groups[p.top[y * p.size + x]].key !== 'hat') y--;
    const under = p.top[(y + 2) * p.size + x];
    if (!q.groups[under].key.startsWith('hairF')) continue;
    least = Math.min(least, Math.max(...Array.from({ length: 16 }, (_, k) => Math.abs(lum[p.top[(y - k) * p.size + x]] - lum[under]))));
  }
  return least;
};
const HAT8_SCHOOL = 13;
test('F160｜帽×髪⑰学生帽の つばの 下のふちは、どの髪色の 前髪の 上でも 見分けられる（黒い つばと 黒い前髪が つながって、つばの 片がわが たれ下がって 見えない。見せている 前髪の全部 × 髪色の全部）', () => {
  let seen = 0;
  for (const back of [0, 6]) for (const front of every('front').slice(1)) {
    if (HAT8.browOf(HAT8_art(HAT8_SCHOOL, front, back)).area < HAT8.DUST) continue;
    seen++;
    for (const hairColor of every('hairColor')) {
      const v = HAT8_visor(HAT8_art(HAT8_SCHOOL, front, back, 0, { hairColor }));
      assert.ok(v >= HAT8_EDGE, `${HAT8_at(HAT8_SCHOOL, front, back, 0)} × 髪色 ${hairColor}: 明るさの差 ${v.toFixed(0)}`);
    }
  }
  // 学生帽の下で 見せている前髪は 重めぱっつん だけ（× うしろ髪 2）
  assert.ok(seen >= 2, `${seen}`);
});

test('F160｜検査が効いている 帽×髪⑰: ふちの つやの 無い つば（直す前の形。黒い板だけ）は、黒い前髪と 見分けられない', () => {
  const art = HAT8_art(HAT8_SCHOOL, 29);
  const plain = { ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: [{ k: 'p', d: 'M20 26 H80 V31 Q50 43 20 31 Z', f: '#2B2725' }] } : g)) };
  assert.ok(HAT8_visor(plain) < HAT8_EDGE / 2);
});
