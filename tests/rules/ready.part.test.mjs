// 役割: 書き忘れると黙って抜ける物を止める（毛束の表・書き出しておくデータ）。書き出してある置き場所・おさめ方（src/core/pattern/readyData.ts）が、いまの形・札・決まりで測った物と同じかを見る
//   落ちたら `pnpm fit` を流して、変わった組の絵を見てからコミットする
// 入出力: なし（node --test tests/rules/ready.part.test.mjs）
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FRONT } from '../../src/core/hairFlow/cap.ts';
import { FREE } from '../../src/core/hairFlow/free.ts';
import { front, FRONT_NAMES, TUFTS } from '../../src/core/hairFront.ts';
import { measureLive, ready, wayOf } from '../../src/core/pattern/ready.ts';
import { READY } from '../../src/core/pattern/readyData.ts';
import { fitted } from '../../tools/fit.mjs';

const lines = (text) => text.split('\n');
test('書き出してある置き場所は、いまの形で測り直した物と同じ（ちがえば、pnpm fit を流す）', async () => {
  const [kept, now] = [lines(readFileSync(new URL('../../src/core/pattern/readyData.ts', import.meta.url), 'utf8')), lines(await fitted())];
  const [was, is] = [new Set(kept), new Set(now)];
  assert.deepEqual({ 古い: kept.filter((l) => !is.has(l)), 新しい: now.filter((l) => !was.has(l)) }, { 古い: [], 新しい: [] }, 'pnpm fit を流して、変わった組の絵を見てください');
  assert.equal(now.join('\n'), kept.join('\n'));
});

test('書き出していない番号・置き方は、いつもの値にせず、その場で測る', () => {
  measureLive(false);
  const { size, ways } = READY.seat;
  const measured = () => '測った';
  assert.equal(ready('seat', [size[0], 0, 0, 0, 0, 0], measured), '測った', '足したばかりのかぶり物');
  assert.equal(ready('seat', [0, size[1], 0, 0, 0, 0], measured), '測った', '足したばかりの前髪');
  const at = [8, 2, 1, 1, 1, 1];
  assert.equal((ways[at[1]] >> wayOf(at)) & 1, 0, '起きない置き方の見本');
  assert.equal(ready('seat', at, measured), '測った', '書き出した時に起きなかった置き方');
  assert.notEqual(ready('seat', [8, 2, 0, 0, 0, 0], measured), '測った', '反例: 書き出してある組は、測らずに読む');
});

test('毛束の表（hairFlow/cap.ts・free.ts）に、前髪の番号が全部書いてある（毛束の無い前髪は []）', () => {
  const left = (table) => FRONT_NAMES.map((name, i) => `${i} ${name}`).filter((_, i) => !Array.isArray(table[i]));
  assert.deepEqual({ cap: left(FRONT), free: left(FREE) }, { cap: [], free: [] });
  assert.deepEqual(left({ ...FRONT, 13: undefined }), ['13 アップバング'], '反例: 1つ書き忘れると見つかる');
});

test('はね毛: 印（tuft）の付いた紙のある前髪は、玉をよける角度の表（hairFront.ts の TUFTS）にもある。表の形と、描く形が同じ', () => {
  const drawn = FRONT_NAMES.flatMap((_, i) => { const papers = front(i, '#333333').filter((s) => s.tuft); return papers.length ? [[i, papers.map((s) => s.d).join(' ')]] : []; });
  assert.deepEqual(drawn, Object.entries(TUFTS).map(([i, { d }]) => [Number(i), d]));
});

test('描いた後で測り直すと、古い値が混ざるので例外になる', () => {
  measureLive(false);
  ready('tuck', [1, 2], () => null);
  assert.throws(() => measureLive(true), /描いた後では/);
});
