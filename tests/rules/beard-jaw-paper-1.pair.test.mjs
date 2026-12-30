// 役割: 「形の決まり」の契約テスト。あご・ほおの ひげ × 口の組（ひげの一覧の 奇数番め）。口が大きくても・下がっても、消えない・途切れない・口にのらない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-jaw-paper-1.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countOf } from '../../src/core/code.ts';
import { JAW_BEARDS } from '../../src/core/details.ts';
import { jawFaults } from './lib/face-beard.mjs';

test('⑨あご・ほおのひげは、口を大きくしても・めがねや鼻で口が下がっても、消えない・あごのまん中で途切れない・口の紙にのらない（ひげの一覧の 奇数番め）［F292］', () => {
  const kinds = JAW_BEARDS.filter((_, i) => i % 2 === 0);
  const { bad, n, spots } = jawFaults(kinds);
  assert.equal(n, kinds.length * countOf('shape') * countOf('mouth') * spots);
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});
