// 役割: 配色（palettes.ts）の契約。どの顔に当てても全部の色が決まり、となり合う紙が見分けられ、毎回同じになる
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faceSvg, fromCode, paletteColors, PALETTES, randomFace } from '../src/index.ts';

const KEYS = ['skin', 'hair', 'hat', 'wear', 'glasses', 'background'];
const faces = Array.from({ length: 400 }, () => randomFace());
const far = (a, b) => Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

test('用意した配色は、どの顔でも全部の色が決まり、髪・肌・服・背景が見分けられる', () => {
  for (const [name, p] of Object.entries(PALETTES)) {
    for (const f of faces) {
      const c = paletteColors(f, name);
      for (const k of KEYS) assert.match(c[k], /^#[0-9A-F]{6}$/i, `${name}.${k}`);
      for (const [a, b] of [['skin', 'hair'], ['skin', 'background'], ['hair', 'background'], ['wear', 'background']]) assert.ok(far(c[a], c[b]) > 24, `${name}: ${a} ${c[a]} と ${b} ${c[b]} が近すぎる`);
      assert.deepEqual(paletteColors(f, p), c);
    }
  }
});

test('1つの配色で、大勢がちがう色の組になる', () => {
  for (const name of Object.keys(PALETTES)) assert.ok(new Set(faces.map((f) => JSON.stringify(paletteColors(f, name)))).size >= 20, name);
});

test('自分の配色を使える。書きまちがいは、どこが悪いか分かる', () => {
  const mine = { skin: ['#fdc'], hair: ['#123'], cloth: ['#e33', '#fff'], glasses: ['#123'], background: ['#9cf'] };
  assert.equal(paletteColors(faces[0], mine).background.toLowerCase(), '#99ccff');
  assert.ok(faceSvg(faces[0], { colors: paletteColors(faces[0], mine) }).startsWith('<svg'));
  assert.throws(() => paletteColors(faces[0], 'toString'), /unknown palette/);
  assert.throws(() => paletteColors(faces[0], { ...mine, hair: [] }), /palette\.hair/);
  assert.throws(() => paletteColors(faces[0], { ...mine, hair: ['red'] }));
  for (const hair of [Array(1), [['#123']], [null]]) assert.throws(() => paletteColors(faces[0], { ...mine, hair }), /palette\.hair\[0\]/);
});

test('自作の配色でも、避けられるなら髪・服と背景を同じ色にしない', () => {
  const p = { skin: ['#fff'], hair: ['#000'], background: ['#000', '#00f'], cloth: ['#f00', '#0f0'], glasses: ['#333'] };
  for (const f of faces) assert.equal(paletteColors(f, p).background, '#0000FF');
  const q = { skin: ['#fff'], hair: ['#000', '#f00'], cloth: ['#000', '#00f'], background: ['#0f0'], glasses: ['#000'] };
  for (const f of faces.map((x) => ({ ...x, hat: 1 }))) assert.equal(new Set([paletteColors(f, q)].flatMap((c) => [c.hair, c.wear, c.hat])).size, 3);
  assert.deepEqual(paletteColors('f29b60a070633m33336331331001100k4c', 'soda'), paletteColors({ ...fromCode('f29b60a070633m33336331331001100k4c') }, 'soda'));
});
