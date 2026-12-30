// 役割: 髪とかぶり物の札の表（lib/hairTags.mjs）が、全部の番号を正しい名前で持っている
//   part ＝ パーツ1つだけで合否が出る。新しい番号を足して札を書き忘れたら、ここで止まる
// 入出力: なし（node --test tests/rules/hair-tags.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { MEANS, TAGS, tagged } from './lib/hairTags.mjs';

const NAMES = { front: FRONT_NAMES, back: BACK_NAMES, hat: HAT_NAMES };

test('札の表: 前髪・うしろ髪・かぶり物の全部の番号に1行ずつあり、名前が絵の名前と合う', () => {
  for (const part of Object.keys(NAMES)) assert.deepEqual(TAGS[part].map(([name]) => name), [...NAMES[part]], part);
});

test('札の表: 意味の書いてある札だけを使う・1つも付いていない札が無い', () => {
  for (const part of Object.keys(NAMES)) {
    const used = new Set(TAGS[part].flatMap(([, ...tags]) => tags));
    assert.deepEqual([...used].sort(), Object.keys(MEANS[part]).sort(), part);
  }
});

test('検査が効いている 札の表: 番号を足して行を書き忘れると、札を読んだ時に止まる・知らない札も止まる', () => {
  const last = TAGS.hat.pop();
  try {
    assert.throws(() => tagged('hat', 'pin'), /札の表が/);
  } finally {
    TAGS.hat.push(last);
  }
  assert.throws(() => tagged('hat', 'nothing'), /知らない札/);
});
