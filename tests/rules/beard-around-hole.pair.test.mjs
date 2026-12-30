// 役割: 「形の決まり」の契約テスト。口を囲むひげ × 口の組。口を 大きな だ円で くり抜かない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-around-hole.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { BEARD_KEYS, beardFace, MOUTH_BOX, MOUTH_SIZE, withBeard } from './lib/face-beard.mjs';
import { every, RES } from './lib/face-paint.mjs';
import { AROUND_BEARDS } from './lib/face-tags.mjs';

/** 口のすぐ下（まん中）の肌・口のすぐ上（まん中）の肌の、高さの上限（枠の座標）。口をよける穴は、くちびるより ひとまわり大きいだけ */
const UNDER_LIP_MAX = 2;
const OVER_LIP_MAX = 2;

/** 口をよける穴の不具合: まん中の列で、口のふちから ひげの紙までの肌の高さ */
function holeFaults(art) {
  const p = paint(art, RES, MOUTH_BOX);
  const mouthAt = p.masks[p.keys.indexOf('mouth')];
  const hairAt = BEARD_KEYS.map((k) => p.keys.indexOf(k)).filter((i) => i >= 0).map((i) => p.masks[i]);
  const cx = Math.round((50 - MOUTH_BOX.x) * RES);
  const at = (y) => y * MOUTH_SIZE + cx;
  const rows = Array.from({ length: MOUTH_SIZE }, (_, y) => y);
  const lips = rows.filter((y) => mouthAt[at(y)]);
  const hair = rows.filter((y) => hairAt.some((m) => m[at(y)]));
  const [top, low] = [Math.min(...lips), Math.max(...lips)];
  const over = (top - 1 - Math.max(-Infinity, ...hair.filter((y) => y < top))) / RES;
  const under = (Math.min(Infinity, ...hair.filter((y) => y > low)) - low - 1) / RES;
  const bad = [];
  if (!(over <= OVER_LIP_MAX)) bad.push(`口の上に 肌が ${over}`);
  if (!(under <= UNDER_LIP_MAX)) bad.push(`口の下に 肌が ${under}`);
  return bad;
}

test('ひげ②口を囲むひげは、口を 大きな だ円で くり抜かない（くちびるより ひとまわり大きいだけ。まん中は、下くちびるのすぐ下に 毛を残す）［F295］', () => {
  const bad = [];
  for (const kind of AROUND_BEARDS) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const faults = holeFaults(beardFace({ beard: kind, shape, mouth, mouthSize }));
    if (faults.length) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: ${faults.join(' / ')}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ②: 口のまわりを だ円の穴で くり抜いた ひげは 出る［F295］', () => {
  const cut = 'M30 58 H70 V90 H30 Z M43 68 A7 4.8 0 1 0 57 68 A7 4.8 0 1 0 43 68 Z';
  const faults = holeFaults(withBeard([['beard', [{ k: 'p', d: cut, f: '#48352b', rule: 'evenodd' }]]])).join();
  assert.match(faults, /口の上に/);
  assert.match(faults, /口の下に/);
});
