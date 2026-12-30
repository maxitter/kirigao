// 役割: 外から使う入口（src/index.ts）の契約テスト。
// 使い方: node --test tests/api.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as K from '../src/index.ts';
import { codec } from '../src/core/code.ts';
import { BGS, CATEGORIES, HAIR_SETS, hairSetOf, pickFace, withHairSet } from '../src/kit.ts';
import { seeded } from './seeded.mjs';

test('符号: 34文字（36種類目までのパーツだけの顔）。37種類目からのパーツを使った顔だけ、長い f3。顔 → 符号 → 顔で元に戻る。読めない符号は null / 例外', () => {
  for (let i = 0; i < 500; i++) {
    const face = K.randomFace();
    const code = K.toCode(face);
    assert.match(code, Object.values(face).every((v) => v < 36) ? /^f2[0-9a-z]{32}$/ : /^f3[0-9a-z]{64,}$/);
    assert.deepEqual(K.fromCode(code), face);
  }
  for (const bad of ['', null, undefined, 'f2', 'x'.repeat(34), `f2${'z'.repeat(32)}`, `f1${'0'.repeat(32)}`, `f2${'0'.repeat(33)}`, `F2${'0'.repeat(32)}`]) assert.equal(K.fromCode(bad), null, String(bad));
  assert.throws(() => K.faceSvg('nope'), TypeError);
});

test('一部だけの顔: 足りない所は標準。範囲の外・数でない値でも、絵は壊れない', () => {
  assert.deepEqual(K.toFace({}), K.BASE);
  const face = K.toFace({ front: 999, back: -5, eye: 1.6, nose: Number.NaN, unknown: 3 });
  assert.equal(face.front, K.countOf('front') - 1);
  assert.equal(face.back, 0);
  assert.equal(face.eye, 2);
  assert.equal(face.nose, K.BASE.nose);
  assert.ok(!('unknown' in face));
  assert.doesNotMatch(K.faceSvg({ front: 999, eye: 1.6 }), /NaN|undefined/);
});

test('おまかせの顔: 乱数を渡すと、いつも同じ顔。符号でそのまま戻る', () => {
  const at = (text) => K.toCode(K.randomFace(seeded(text)));
  assert.equal(at('a'), at('a'));
  const codes = Array.from({ length: 2000 }, (_, i) => at(`${i}`));
  assert.equal(new Set(codes).size, 2000);
  for (const code of codes) assert.ok(K.fromCode(code));
});

test('SVG: 続けて作っても、切り抜きの名前が重ならない。id を渡すと、毎回同じ文字列', () => {
  const ids = (svg) => [...svg.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
  const all = Array.from({ length: 50 }, (_, i) => ids(K.faceSvg(K.presetFace(i % 24)))).flat();
  assert.equal(new Set(all).size, all.length);
  assert.equal(K.faceSvg(K.presetFace(1), { id: 'a' }), K.faceSvg(K.presetFace(1), { id: 'a' }));
  for (const layers of [false, true]) {
    const svg = K.faceSvg(K.presetFace(11), { layers });
    for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids(svg).includes(id), `無い切り抜きを使っている: ${id}`);
  }
});

test('SVG: 大きさ・写す範囲・背景・名前', () => {
  assert.match(K.faceSvg({}, { size: 64 }), /^<svg [^>]*width="64" height="64" viewBox="0 0 100 100" aria-hidden="true">/);
  assert.match(K.faceSvg({}, { size: 128, view: 'bust' }), /width="128" height="142"/);
  assert.doesNotMatch(K.faceSvg({}, { fluid: true }), /<svg[^>]* width=/);
  assert.ok(K.faceSvg({ bg: 3 }).includes(`fill="${BGS[3]}"`));
  assert.ok(!K.faceSvg({ bg: 3 }, { background: false }).includes(BGS[3]));
  assert.match(K.faceSvg({}, { title: '"><script>' }), /aria-label="&#34;&#62;&#60;script&#62;"/);
});

test('色の差し替え: 指定した色で描く。#rgb も読む。色でない文字・範囲・id は、SVG に入れずに例外', () => {
  const svg = K.faceSvg(K.presetFace(0), { colors: { skin: '#abc', hair: '#123456', background: '#00FF00' } });
  for (const c of ['#AABBCC', '#123456', '#00FF00']) assert.ok(svg.includes(c), c);
  assert.equal(K.faceSvg({}, { id: 'a', colors: {} }), K.faceSvg({}, { id: 'a' }));
  for (const colors of [{ skin: 'red' }, { hair: '"/><script>' }, { background: '#12' }]) assert.throws(() => K.faceSvg({}, { colors }), TypeError);
  for (const view of ['0 0 1 1"><x', '0 0 . 100', '0 0 0 100', '0 0 100 0', '0 0 100', '0 0 1.2.3 100', '0 0 100 100 1', '', '- 0 1 1', '0 0 -5 5']) assert.throws(() => K.faceSvg({}, { view }), TypeError, view);
  assert.match(K.faceSvg({}, { view: '-4.5 -.5 100 50', size: 100 }), /height="50"/);
  assert.throws(() => K.faceSvg({}, { id: 'a"b' }), TypeError);
  for (const size of [0, -1, Number.NaN, Infinity]) assert.throws(() => K.faceSvg({}, { size }), TypeError);
});

test('data URL: 開くと、同じ絵の SVG', () => {
  const url = K.faceDataUrl(K.presetFace(2), { size: 80 });
  assert.ok(url.startsWith('data:image/svg+xml,'));
  assert.equal(decodeURIComponent(url.slice(19)), K.faceSvg(K.presetFace(2), { size: 80, id: 'k' }));
});

test('符号のまま toCode に渡しても、同じ符号', () => {
  const code = 'f29b60a070633m33336331331001100k4c';
  assert.equal(K.toCode(code), code);
  assert.throws(() => K.toCode('nope'), TypeError);
});

test('faceArt の返す物を書き替えても、ほかの絵は変わらない', () => {
  const before = K.faceSvg({}, { id: 'a' });
  const art = K.faceArt({});
  art.bg = 'red';
  art.groups.length = 0;
  assert.equal(K.faceSvg({}, { id: 'a' }), before);
});

test('自動の名前は呼ぶたびに違う。React の useId も渡せる', () => {
  assert.notEqual(K.faceSvg({}), K.faceSvg({}));
  for (const id of [':r1:', '«r1»', '_r_1_']) assert.match(K.faceSvg({}, { id }), /url\(#[\w-]*r_?1_/);
  assert.notEqual(K.faceSvg({}, { id: ':r1:' }), K.faceSvg({}, { id: '_r1_' }));
});

test('data URL は、引用符なしの url() に入れられる', () => assert.doesNotMatch(K.faceDataUrl(K.randomFace(), { title: "it's (me)" }), /['"()\s]/));

test('describeFace は、描かれている物を言う', () => {
  assert.equal(K.describeFace(K.toFace({ front: 3, back: 3, hairColor: 2, glasses: 1, wear: 3, wearColor: 12 }), 'ja').split('、')[0], '髪は茶色のぱっつんとボブ');
  assert.match(K.describeFace(K.toFace({ glasses: 1 })), /^no hair; .*glasses: Round/);
});

test('保存データの検証: fromCode は、何を渡しても例外にならない', () => {
  for (const bad of [{ length: 34 }, [], 5, true, Symbol('x'), { toString: 0 }]) assert.equal(K.fromCode(bad), null);
});

test('符号の伸びしろ: 種類が36を超えても、パーツが増えても、f2 の符号は同じ顔で読めて、同じ符号に戻る', () => {
  const code = K.toCode(K.presetFace(3));
  const more = [...K.PARTS.map(([part, n]) => [part, part === 'front' ? 80 : n]), ['scarf', 5]];
  const later = codec(more, { ...K.BASE, scarf: 0 });
  assert.equal(later.write(later.read(code)), code);
  for (const change of [{ front: 36 }, { front: 79 }, { scarf: 4 }]) {
    const face = { ...later.read(code), ...change };
    const long = later.write(face);
    assert.match(long, /^f3[0-9a-z]{66}$/);
    assert.deepEqual(later.read(long), face);
    assert.equal(K.fromCode(long), null, '新しい版の符号は、古い版では null');
  }
  // パーツが増える前に書いた短い f3 も読める
  const before = codec(more.slice(0, 32), K.BASE);
  assert.equal(later.read(before.write({ ...K.BASE, front: 50 })).scarf, 0);
});

test('外へ出す一覧は、書き替えられない（並べ替えで符号が変わらない）', () => {
  for (const list of [K.PARTS, K.PARTS[0], K.PALETTES.soda.hair, K.BASE, HAIR_SETS[0], CATEGORIES[0].pages]) assert.ok(Object.isFrozen(list));
  assert.throws(() => K.PARTS.reverse(), TypeError);
});

test('範囲の外の番号は、どの関数でも範囲に収める', () => {
  assert.deepEqual(K.presetFace(999), K.presetFace(K.PRESET_COUNT - 1));
  assert.equal(pickFace(K.BASE, 'front', 999).front, K.countOf('front') - 1);
  assert.equal(hairSetOf(withHairSet(K.BASE, 999)), HAIR_SETS.length - 1);
});

test('範囲の書き方は SVG の viewBox と同じ（カンマ・続いた空白も読む）。高さは 0 にならない', () => {
  const at = (view) => K.faceSvg({}, { id: 'a', view });
  for (const view of ['0,0,100,100', ' 0  0 100 100 ', '0, 0, 1e2, 100']) assert.equal(at(view), at('0 0 100 100'));
  assert.doesNotMatch(at('0 0 100000 1'), /height="0"/);
});

test('名前に壊れた文字があっても、data URL を作れる', () => assert.match(decodeURIComponent(K.faceDataUrl({}, { title: 'a\uD800b' })), /aria-label="a\uFFFDb"/));
