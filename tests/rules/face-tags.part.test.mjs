// 役割: 「形の決まり」のテストが読む札（lib/face-tags.mjs）の契約テスト。パーツを足したのに札を書き忘れると、ここで止まる（決まりから黙って外れない）。
//   単体で測る（*.part）。ほかの rules のテストより先に、これが通ること
// 使い方: node --test tests/rules/face-tags.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countOf } from '../../src/core/code.ts';
import { BEARD_NAMES, LIP_BEARDS, MOUTH_BEARDS } from '../../src/core/details.ts';
import { EYE_NAMES, MOUTH_NAMES, NOSE_NAMES } from '../../src/core/features.ts';
import { wear, WEAR_NAMES } from '../../src/core/wear.ts';
import { beardFace, lipPixels, MOUTH_SIZE } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';
import * as tags from './lib/face-tags.mjs';
import { buttonRow } from './lib/face-wear.mjs';

/** 札の無い番号・もう無い番号・知らない札の名前 */
const tagFaults = (table, names, known) => [
  ...names.flatMap((name, kind) => (table[kind] ? [] : [`${kind} ${name}: 札が無い（lib/face-tags.mjs に書く）`])),
  ...Object.keys(table).filter((kind) => !names[kind]).map((kind) => `${kind}: 札だけあって パーツが無い`),
  ...Object.entries(table).flatMap(([kind, tag]) => Object.keys(tag).filter((key) => !known.includes(key)).map((key) => `${kind}: 知らない札 ${key}`)),
];

test('服・目・鼻・口は、全部の番号に札がある（足したパーツが、決まりの対象から黙って外れない）', () => {
  assert.deepEqual(tagFaults(tags.WEAR_TAGS, WEAR_NAMES, ['marks', 'rib', 'round', 'seam', 'button', 'rim', 'tie']), []);
  for (const [kind, tag] of Object.entries(tags.WEAR_TAGS)) assert.equal(typeof tag.marks, 'number', `${WEAR_NAMES[kind]}: 目立つ紙の数（marks）が無い`);
  assert.deepEqual(tagFaults(tags.EYE_TAGS, EYE_NAMES, ['lash', 'bow']), []);
  assert.deepEqual(tagFaults(tags.NOSE_TAGS, NOSE_NAMES, ['front']), []);
  assert.deepEqual(tagFaults(tags.MOUTH_TAGS, MOUTH_NAMES, ['tongue', 'shade']), []);
  assert.deepEqual([WEAR_NAMES, EYE_NAMES, NOSE_NAMES, MOUTH_NAMES].map((list) => list.length), ['wear', 'eye', 'nose', 'mouth'].map(countOf));
});

test('検査が効いている 札: 札の無い番号・書きまちがえた札は 出る', () => {
  assert.equal(tagFaults({ 0: {} }, ['ある', '足した物'], []).length, 1);
  assert.equal(tagFaults({ 0: { ribb: true } }, ['ある'], ['rib']).length, 1);
});

test('ひげの分け方は、形から測っても いまの品ぞろえの分け方と同じ（測り方が変わって、対象から外れるひげが 出ない）', () => {
  const now = (list) => list.filter((kind) => kind <= 12);
  assert.deepEqual(now(tags.STUBBLES), [1, 10, 11]);
  assert.deepEqual(now(tags.LIP_BEARDS), [2, 3, 8]);
  assert.deepEqual(now(tags.STRAND_BEARDS), [2, 3, 4, 5, 6, 7, 8, 9, 12]);
  assert.deepEqual(now(tags.CHEEK_BEARDS), [1, 5, 6, 7, 11]);
  assert.deepEqual(now(tags.CHIN_BEARDS), [4, 8, 9, 10, 12]);
  assert.deepEqual(now(tags.HANG_BEARDS), [4, 8, 9, 12]);
  assert.deepEqual(now(tags.AROUND_BEARDS), [1, 6, 7, 9, 11]);
  assert.deepEqual(now(tags.FULL_BEARDS), [6, 7, 9]);
});

test('口の両わきの肌を おおうひげは、MOUTH_BEARDS（口をかこむひげの一覧）に入っている（口のまわりの決まりから 外れない）', () => {
  /** 口の左右どちらにも、口のはしから 2 以内に ひげの紙がある */
  const beside = (kind) => {
    const { hair, lip } = lipPixels(beardFace({ beard: kind }));
    const at = Array.from({ length: MOUTH_SIZE * MOUTH_SIZE }, (_, q) => q).filter(lip);
    const xs = at.map((q) => q % MOUTH_SIZE);
    return [[Math.min(...xs), -1], [Math.max(...xs), 1]].every(([x, way]) => {
      const row = at.filter((q) => q % MOUTH_SIZE === x).at(-1) - x;
      return Array.from({ length: 8 }, (_, i) => row + x + way * (i + 1)).some(hair);
    });
  };
  const seen = every('beard').slice(1).filter(beside);
  assert.deepEqual(seen.filter((kind) => !MOUTH_BEARDS.includes(kind)).map((kind) => BEARD_NAMES[kind]), []);
  assert.ok(seen.length >= tags.FULL_BEARDS.length, `口の両わきに ひげがある物 ${seen}`);
});

test('口ひげの札（lip）は、口ひげの紙を描くひげの全部に付く（書き忘れると、鼻・口・めがねとの点検から外れる）', () => {
  assert.deepEqual([...LIP_BEARDS], tags.LIP_BEARDS);
});

test('ボタンの札は、実際に ボタンの並びがある服と同じ（札を書き忘れた服が、ボタンの決まりから外れない）', () => {
  const real = every('wear').filter((kind) => { const w = wear(kind, '#3b5b8c', 0); return [...w.on, ...w.front].some((sh) => buttonRow(sh).length); });
  assert.deepEqual(tags.BUTTONED, real);
});

test('フードの服は パーカーだけ（フードの決まりは パーカーの紙の並びで測る。2 着めを足したら、wear-hood-* のテストの対象に加える）', () => {
  assert.deepEqual(tags.HOODS.map((kind) => WEAR_NAMES[kind]), ['パーカー']);
});
