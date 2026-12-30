// 役割: 紙の質感（grain.ts）の契約。画面全体でなく紙の形に貼り、層ごとに1回だけ。質感なしの絵は変えない
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathPoints } from '../src/core/geom.ts';
import { faceSvg, randomFace } from '../src/index.ts';

const faces = Array.from({ length: 200 }, () => randomFace());

test('質感は1つの層に1回だけ。画像は1回だけ書く', () => {
  for (const f of faces) {
    const s = faceSvg(f, { grain: 'g.png', id: 'a-' });
    assert.equal(s.match(/g\.png/g).length, 1);
    const names = [...s.matchAll(/<clipPath id="([^"]*-g)"/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length);
    assert.ok(names.length <= 14, `切り抜きが多い: ${names.length}`);
    assert.ok(names.includes('a-head-g') && names.includes('a-torso-g'));
  }
});

test('切り抜きの輪は、全部同じ向き（重なっても穴があかない）', () => {
  for (const f of faces)
    for (const [, name, d] of faceSvg(f, { grain: 'g.png' }).matchAll(/<clipPath id="[^"]*?-(\w+)-g"><path d="([^"]*)"/g))
      for (const r of pathPoints(d, 4)) {
        const area = r.reduce((a, [x, y], i) => a + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * y, 0);
        assert.ok(area > -0.5, `${name} に逆回りの輪がある: ${area}`);
      }
});

test('層を分けて描くと、質感は自分の紙の層に入る（紙だけを動かしても、ずれない）', () => {
  for (const f of faces)
    for (const part of faceSvg(f, { grain: 'g.png', layers: true }).split('<g data-layer="').slice(1))
      for (const [, name] of part.matchAll(/<clipPath id="[^"]*?-(\w+)-g"/g)) assert.equal(name, part.slice(0, part.indexOf('"')));
});

test('背景の紙が無い所に、質感だけを出さない', () => {
  assert.doesNotMatch(faceSvg(faces[0], { grain: 'g.png', view: '200 200 10 10' }).replace(/<g[ >].*/, ''), /<use/);
});

test('質感を省くと、質感の部品を1つも書かない', () => {
  for (const f of faces.slice(0, 20)) assert.doesNotMatch(faceSvg(f), /<use|<image|-g"/);
});
