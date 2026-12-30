// 役割: 「形の決まり」の契約テスト。口を囲むひげ × 口の組。口のまわりの肌が 細く ひとまわりで、歯・開いた口に見えない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-around-skin.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { beardFace, LIP_SKIN_MAX, skinAround, withBeard } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';
import { AROUND_BEARDS } from './lib/face-tags.mjs';

test('ひげ⑤口を囲むひげは、くちびるのすぐ外から生える（口のまわりの肌は 細く ひとまわり。口より広い 台形の肌・線と線の間の肌が、開いた口・歯に見えない）［F295］', () => {
  const bad = [];
  for (const kind of AROUND_BEARDS) for (const shape of every('shape')) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const skin = skinAround(beardFace({ beard: kind, shape, mouth, mouthSize }));
    if (skin > LIP_SKIN_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: 肌が ${skin}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑤: 口の下を 台形に広くあけた ひげは 出る［F295］', () => {
  const cut = 'M30 58 H70 V90 H30 Z M43.4 66 H56.6 L54 74 H46 Z';
  assert.ok(skinAround(withBeard([['beard', [{ k: 'p', d: cut, f: '#48352b', rule: 'evenodd' }]]])) > LIP_SKIN_MAX * 1.05);
});
