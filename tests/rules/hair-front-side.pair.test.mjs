// 役割: 前髪の横の先・帯・分け目・うず
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-side.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { coversEars } from '../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { RES, every } from './lib/hairBase.mjs';
import { openEdges } from './lib/hairInner.mjs';

/** 前髪H: 横をおろした うしろ髪の 横の面（枠の座標。まん中からの距離と 高さ）に、影つきの紙の ふちが 出てよい長さ（枠の座標） */
const SIDE_FACE = { from: 24.6, to: 28.8, top: 42, bottom: 62 };
const LEAF_MAX = 6;
/** 18 くるくるは、横が 巻き毛の玉で終わる髪（ひとつながりの面に しない） */
const ENDS_IN_CURLS = 18;
const leafOf = (art) =>
  openEdges(art, 'hairFrontFree').reduce((n, { shape, px }) => {
    if (shape.lift === 0) return n;
    return n + px.filter((q) => {
      const [x, y] = [Math.abs((q % (100 * RES)) / RES - 50), Math.floor(q / (100 * RES)) / RES];
      return x >= SIDE_FACE.from && x <= SIDE_FACE.to && y >= SIDE_FACE.top && y <= SIDE_FACE.bottom;
    }).length;
  }, 0) / RES;
test('F59｜前髪H: 横をおろした うしろ髪の上に、前髪の横の先の りんかく（影つきの葉・たれ耳）が 出ない（前髪の全部 × 横をおろした うしろ髪の全部）', () => {
  const bad = [];
  for (const kind of every('front')) {
    if (kind === ENDS_IN_CURLS) continue;
    for (const back of every('back').filter((k) => coversEars(k))) {
      const n = leafOf(faceArt({ ...BASE, front: kind, back }));
      if (n > LEAF_MAX) bad.push(`${FRONT_NAMES[kind]}（front ${kind}）× うしろ髪 ${back}: ふちが ${n.toFixed(1)} 出る`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F59｜検査が効いている 前髪H: 横の髪の上に 影つきの葉の形を のせると出る。影の無い つなぎの紙で おおえば 出ない', () => {
  const art = faceArt({ ...BASE, front: 3, back: 3 });
  const leaf = { k: 'p', d: 'M75 26 C79 32 79.6 40 79 45 C78.6 49 77.6 52 75.6 55 C73 53 71.6 49 71.4 44 Z', f: '#333333' };
  const cover = { k: 'p', d: 'M70 24 H81 V62 H70 Z', f: '#333333', lift: 0 };
  const put = (shapes) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes } : g)) });
  assert.ok(leafOf(put([leaf])) > LEAF_MAX * 1.5, `葉を 見のがす ${leafOf(put([leaf]))}`);
  assert.equal(leafOf(put([leaf, cover])), 0);
});
