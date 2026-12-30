// 役割: 並べる顔の契約テスト。同じ人・同じ髪型が並ばない、あとから替えても増えない、かたよらない
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countOf, faceSvg, randomFace, randomFaces, toCode } from '../src/index.ts';
import { wornFace } from '../src/kit.ts';
import { seeded } from './seeded.mjs';

const hair = (f) => `${wornFace(f).front}-${wornFace(f).back}`;
const extra = (list) => list.length - new Set(list).size;

test('40人並べても、同じ人も同じ髪型もいない。100回入れ替えても、そのまま', () => {
  for (const seed of ['a', 'b', 'c']) {
    const rand = seeded(seed);
    const wall = randomFaces(40, { rand });
    for (let i = 0; i < 100; i++) {
      assert.equal(extra(wall.map(toCode)), 0, `${seed} ${i} 同じ人`);
      assert.equal(extra(wall.map(hair)), 0, `${seed} ${i} 同じ髪型`);
      [wall[Math.floor(rand() * 40)]] = randomFaces(1, { avoid: wall, rand });
    }
  }
});

test('500人でも、同じ人はいない', () => assert.equal(extra(randomFaces(500, { rand: seeded('many') }).map(toCode)), 0));

test('avoid は符号でも渡せる。数と符号のまちがいは TypeError。乱数が止まっていても終わる', () => {
  assert.equal(randomFaces(0).length, 0);
  assert.equal(randomFaces(2, { avoid: [toCode({}), { front: 3 }] }).length, 2);
  for (const n of [-1, 1.5, Number.NaN]) assert.throws(() => randomFaces(n), TypeError);
  assert.throws(() => randomFaces(1, { avoid: ['nope'] }), TypeError);
  assert.equal(randomFaces(3, { rand: () => 0.5 }).length, 3);
});

test('おまかせで、どの種類も出る。肌の色はかたよりすぎない', () => {
  const rand = seeded('spread');
  const faces = Array.from({ length: 12000 }, () => randomFace(rand));
  // 前髪「なし」・サイドだけ（上の髪が無い人の髪）・目立つしるしの無い眉は、選んだときだけ
  const rare = { front: [0], back: [24], brow: [0, 9, 13] };
  for (const part of ['front', 'back', 'hairColor', 'hat', 'skin', 'shape', 'ear', 'brow', 'eye', 'glasses', 'beard', 'earring', 'wear', 'bg']) {
    const seen = new Set(faces.map((f) => f[part]));
    const missing = Array.from({ length: countOf(part) }, (_, i) => i).filter((i) => !seen.has(i) && !rare[part]?.includes(i));
    assert.deepEqual(missing, [], part);
  }
  const skins = Array.from({ length: countOf('skin') }, (_, i) => faces.filter((f) => f.skin === i).length);
  assert.ok(Math.max(...skins) < Math.min(...skins) * 3, skins.join());
});

test('乱数が固定でも、帽子が無くて帽子の色だけちがっても、同じ絵は出さない', () => {
  const rand = () => 0.5;
  assert.equal(new Set(randomFaces(300, { rand }).map((f) => faceSvg(f, { id: 'k' }))).size, 300);
  const [a] = randomFaces(1, { rand });
  const [c] = randomFaces(1, { rand, avoid: [{ ...a, hatColor: (a.hatColor + 1) % 5 }] });
  assert.notEqual(faceSvg(a, { id: 'k' }), faceSvg(c, { id: 'k' }));
  // 番号がちがっても絵が同じ顔（背景だけ・鼻が無いときの鼻の位置・帽子に隠れた前髪・髪に隠れた耳）も、同じ人と数える
  const look = (f) => faceSvg(f, { id: 'k', background: false });
  for (const n of [0.02, 0.3, 0.7, 0.95]) {
    const fix = () => n;
    const one = randomFace(fix);
    for (const change of [{ bg: (one.bg + 1) % countOf('bg') }, { noseY: 2 }, { ear: (one.ear + 1) % 3 }, { front: (one.front + 1) % countOf('front') }]) {
      const old = { ...one, ...change };
      const [next] = randomFaces(1, { rand: fix, avoid: [old] });
      assert.notEqual(look(next), look(old), `${n} ${JSON.stringify(change)}`);
    }
  }
  for (const same of [() => 0, rand]) assert.equal(new Set(randomFaces(40, { rand: same }).map((f) => toCode({ ...f, bg: 0 }))).size, 40);
  for (const avoid of [null, {}, new Array(1), [[]]]) assert.throws(() => randomFaces(1, { avoid }), /kirigao/);
});
