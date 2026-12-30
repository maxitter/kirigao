// 役割: パーツの絵が、知らないうちに変わらないことの見張り。golden（224人の顔）で抜ける番号・組が無いように、種類の全部と、髪・かぶり物の2つずつの組の全部を描いて、控え（tally.pictures.json）と比べる
//   種類を足しても、前からある種類の絵は同じはず（足しただけで落ちたら、前の絵を変えてしまっている）
//   絵をわざと変えた時だけ、控えを作り直す: UPDATE_TALLY=1 node --test tests/pictures.test.mjs（どこが変わったかを、目で見てから）
// 入出力: なし（node --test tests/pictures.test.mjs）
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { BASE, countOf } from '../src/core/code.ts';
import { faceSvg } from '../src/index.ts';
import { compare, tally } from './tally.mjs';

/** もとの顔。1つ目は うしろ髪のある顔（髪かざりも 描かれる）、2つ目は 耳が出ていて、色と つまみの 効く物を 全部つけた顔、あとは、くるくる・髪の無い頭（前髪3とは 組めない うしろ髪が 描かれる） */
const BASES = [
  { ...BASE, front: 3, back: 3 },
  { ...BASE, front: 3, back: 0, hat: 1, glasses: 1, nose: 1, brow: 1, cheek: 1, mole: 1, line: 1, beard: 0, earring: 1, wear: 1 },
  { ...BASE, front: 18, back: 0 },
  { ...BASE, front: 0, back: 0 },
];
const drawn = (part, v) => print(BASES.map((face) => ({ ...face, [part]: v })));
const print = (faces) => {
  const hash = createHash('sha256');
  for (const face of faces) hash.update(faceSvg(face, { id: 'p' }));
  return hash.digest('hex').slice(0, 12);
};
const upTo = (n) => Array.from({ length: n }, (_, i) => i);
/** 髪・かぶり物の、2つずつの組。[1つの控えにまとめる側, 相手, 残りの1つの値] */
const PAIRS = [['front', 'back', { hat: 0 }], ['front', 'hat', { back: 0 }], ['back', 'hat', { front: 3 }]];

test('絵が、控えと同じ: 種類の全部', () => {
  tally('pictures', '種類ごと', (kinds) => Object.fromEntries(Object.keys(BASE).flatMap((part) => upTo(kinds[part]).map((v) => [`${part} ${v}`, drawn(part, v)]))));
});

test('検査が効いている: どのパーツも、番号を替えると絵が変わる顔で見ている（隠れて同じ絵になる顔では、変わっても気づけない）', () => {
  for (const part of Object.keys(BASE)) {
    const all = upTo(countOf(part)).map((v) => drawn(part, v));
    assert.deepEqual(all.flatMap((hash, v) => (all.indexOf(hash) < v ? [`${part} ${v} は ${all.indexOf(hash)} と同じ絵`] : [])), []);
  }
});

for (const [one, two, rest] of PAIRS) test(`絵が、控えと同じ: ${one} × ${two} の全部の組`, () => {
  tally('pictures', `${one} × ${two}`, (kinds) => Object.fromEntries(upTo(kinds[one]).map((v) => [`${one} ${v}`, print(upTo(kinds[two]).map((w) => ({ ...BASE, ...rest, [one]: v, [two]: w })))])));
});

test('検査が効いている: 1つの番号の絵が変わると、その番号だけが出る', () => {
  const kept = { 'hat 14': drawn('hat', 14), 'hat 15': drawn('hat', 15) };
  assert.deepEqual(compare(kept, kept), []);
  const got = compare(kept, { ...kept, 'hat 15': print([{ ...BASES[0], hat: 15, hatColor: countOf('hatColor') - 1 }]) });
  assert.equal(got.length, 1);
  assert.match(got[0], /^hat 15: /);
});
