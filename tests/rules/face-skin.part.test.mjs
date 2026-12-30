// 役割: 「形の決まり」の契約テスト。ほっぺ・ほくろの形と、輪郭ごとの首の長さ。パーツ 1 つ × 標準の台（輪郭の全部・肌の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-skin.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { bodyDrop, chinY, headPath, hy, NECK_GIVE, SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { cheek, CHEEK_NAMES, mole as moleOf, MOLE_NAMES } from '../../src/core/details.ts';
import { EYE_S, layout } from '../../src/core/draw.ts';
import { dot as dotOf, fill as fillOf, oval as ovalOf, sym } from '../../src/core/geom.ts';
import { INK, SKINS } from '../../src/core/palette.ts';
import { every } from './lib/face-paint.mjs';

test('⑥体を下げる量: あごが低い輪郭ほど大きい。首は「まる」より NECK_GIVE までしか短くならない。上げない［F229］', () => {
  const chin = (shape) => hy(chinY(shape));
  for (const shape of every('shape')) {
    const drop = bodyDrop(shape);
    assert.ok(drop >= 0, `${SHAPE_NAMES[shape]}: 体を上げている ${drop}`);
    // あごから体までの長さ（まる を 0 として）: 短くなるのは NECK_GIVE まで（丸めの 0.05 を足す）
    const shorter = chin(shape) - chin(0) - drop;
    assert.ok(shorter <= NECK_GIVE + 0.05, `${SHAPE_NAMES[shape]}: 首が まる より ${shorter} 短い`);
  }
  assert.equal(bodyDrop(0), 0);
  // あごが いちばん低い輪郭で、いちばん大きい
  const lowest = every('shape').reduce((a, b) => (chin(b) > chin(a) ? b : a));
  assert.equal(Math.max(...every('shape').map(bodyDrop)), bodyDrop(lowest));
});

/**
 * 反例の小道具: 耳の横から すぐ細くなる 頭の紙（輪郭を直す前の たまご・ほっそり・逆三角。耳たぶと ほおの間に V の すき間が あく）に置きかえる。
 *   いまの輪郭は すき間が あかない（shape.test.mjs の 輪郭②）ので、すき間から のぞく髪の反例は、この頭で組む
 */
const THIN_JAWS = { 1: 'C75 62 61 78 50 78', 2: 'C74 58 58.5 80 50 80', 6: 'C74.6 59 62 73 53.4 78.6 C52 79.6 51 80 50 80' };

test('ほっぺ①ほっぺは、どの輪郭でも（目の高さが まん中の顔）、顔のふちで切れない［F239］', () => {
  const eyeY = layout(BASE).eyeY;
  const box = { x: 0, y: 0, span: 100 };
  const cut = (shapes, d) => {
    const head = raster([fillOf(d, '#fff')], undefined, 8, box);
    return raster(shapes, undefined, 8, box).reduce((n, v, q) => n + (v && !head[q] ? 1 : 0), 0) / 64;
  };
  for (const kind of every('cheek').slice(1)) for (const shape of every('shape')) assert.ok(cut(cheek(kind, '#dd8866', eyeY), headPath(shape)) < 0.3, `${CHEEK_NAMES[kind]}・輪郭 ${SHAPE_NAMES[shape]}: ${cut(cheek(kind, '#dd8866', eyeY), headPath(shape)).toFixed(2)}`);
  // 反例の頭は、テストの中で作った 細いあご（輪郭を直す前の 逆三角）。いまの輪郭は ほおが 耳の下まで 広いので、この ほっぺでも 切れない
  assert.ok(cut([ovalOf(66, eyeY + 6.8, 4.8, 2.6, '#dd8866')], sym(`M50 22 C63.8 22 75 33.6 75 48 ${THIN_JAWS[6]}`)) > 0.6, '検査が効いている: 外へ寄った 横長の ほっぺは出る');
});

test('ほくろ①ほくろは 目より はっきり小さい・墨の色でない・どの肌でも 見える［F287］', () => {
  const lum = (hex) => { const v = parseInt(hex.slice(1), 16); return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255); };
  const over = (ground, shapes) => shapes.reduce((under, sh) => under + (lum(sh.f) - under) * (sh.o ?? 1), lum(ground));
  const eyeR = 2.7 * EYE_S;
  const flaws = (shapes) => {
    const r = Math.max(...shapes.map((sh) => sh.r));
    return [r > eyeR * 0.45 && '大きい', shapes.some((sh) => sh.f === INK) && '目と同じ黒', SKINS.some((skin) => lum(skin) - over(skin, shapes) < 12) && '肌に消える'].filter(Boolean);
  };
  for (const kind of every('mole').slice(1)) assert.deepEqual(flaws(moleOf(kind, layout({ ...BASE, mole: kind }))), [], MOLE_NAMES[kind]);
  assert.deepEqual(flaws([dotOf(0, 0, 1.3, INK)]), ['大きい', '目と同じ黒']);
  assert.deepEqual(flaws([dotOf(0, 0, 0.8, '#7A4A30', 0.4)]), ['肌に消える']);
});
