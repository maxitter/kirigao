// 役割: 点検した量の控え（tally.*.json）と、いまの量を比べる。点検が、知らないうちに減っていないこと・入れ替わっていないことの見張り
// 入出力: tally(file, name, made) … made(kinds) → { 名前: 値 }。kinds = 控えを取った時の、パーツごとの種類の数。その種類だけで数えた値を返す
//   種類を足しても、前からある種類の分は ぴったり同じになるので、手で直す物は無い（足した分は、点検の中の「総当たりになっている」が見る）
//   控えの作り直し: UPDATE_TALLY=1 node --test tests/audit.test.mjs tests/auditTiles.test.mjs tests/pictures.test.mjs（点検する組や絵を、わざと変えた時だけ。中身が変わったわけを確かめてから）
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BASE, countOf } from '../src/core/code.ts';

const kindsNow = () => Object.fromEntries(Object.keys(BASE).map((part) => [part, countOf(part)]));

/** 控え kept とちがう所の列（空なら合格） */
export const compare = (kept, got) =>
  Object.keys({ ...kept, ...got }).filter((key) => !(key in got && key in kept && JSON.stringify(kept[key]) === JSON.stringify(got[key]))).map((key) => `${key}: 控え ${JSON.stringify(kept[key])} → いま ${JSON.stringify(got[key])}`);

export function tally(file, name, made) {
  const url = new URL(`./tally.${file}.json`, import.meta.url);
  const all = existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : {};
  const now = kindsNow();
  if (process.env.UPDATE_TALLY) {
    writeFileSync(url, `${JSON.stringify({ ...all, [name]: { kinds: now, got: made(now) } }, null, 1)}\n`);
    return;
  }
  assert.ok(all[name], `控え ${file} に ${name} が無い`);
  const { kinds, got } = all[name];
  assert.deepEqual(compare(got, made(kinds)), [], `控えとちがう（${name}）`);
}
