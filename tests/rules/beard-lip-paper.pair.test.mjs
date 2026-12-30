// 役割: 「形の決まり」の契約テスト。口ひげ × 口の組。口ひげの紙が、どの大きさ・高さの口にも かからない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-lip-paper.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countOf } from '../../src/core/code.ts';
import { BEARD_NAMES, lipReach } from '../../src/core/details.ts';
import { layersAt, MOUTH_SIZE, PUSHES } from './lib/face-beard.mjs';
import { every } from './lib/face-paint.mjs';
import { LIP_BEARDS } from './lib/face-tags.mjs';

test('⑧口ひげは、どの口・どの大きさ・どの高さでも、口の紙に かからない［F291］', () => {
  const bad = [];
  let n = 0;
  for (const kind of every('beard').slice(1)) {
    if (!lipReach(kind).pts.length) continue;
    for (const mouth of every('mouth')) for (const mouthSize of every('mouthSize')) for (const mouthY of [0, 6]) for (const push of [PUSHES[0], PUSHES[3]]) {
      const { on } = layersAt({ beard: kind, mouth, mouthSize, mouthY, ...push });
      const [lip, mouthAt] = [on('beardLip'), on('mouth')];
      let over = 0;
      for (let q = 0; q < MOUTH_SIZE * MOUTH_SIZE; q++) if (lip(q) && mouthAt(q)) over++;
      if (over) bad.push(`${BEARD_NAMES[kind]} × mouth ${mouth} size ${mouthSize} y ${mouthY} ${JSON.stringify(push)}: ${over} 画素`);
      n++;
    }
  }
  assert.equal(n, LIP_BEARDS.length * countOf('mouth') * countOf('mouthSize') * 2 * 2);
  assert.deepEqual(bad, []);
});
