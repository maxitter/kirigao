// 役割: 毛先が額に落ちる前髪は、下のふちが毛束の先でできる
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-tuft.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ribbon as FRONT8_ribbon } from '../../src/core/geom.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { every } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';
import { FRONT8_TUFTED, FRONT8_art, FRONT8_hem } from './lib/hairTuft.mjs';

test('F44｜前髪AJ②: 6 種の 下のふちは、こめかみから こめかみまで 毛束の紙（毛先の うしろに、土台の なめらかな 線が 見えない）。うしろ髪なし・ロング × 輪郭の全部', () => {
  const bad = [];
  for (const front of FRONT8_TUFTED) for (const back of [0, 3]) for (const shape of every('shape')) {
    const { behind } = FRONT8_hem(FRONT8_art(front, { back, shape }));
    if (behind > 0.02) bad.push(`${FRONT_NAMES[front]} × うしろ髪 ${back} × 輪郭 ${shape}: ${behind.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});

/** 流す前髪・分ける前髪（下のふちが なめらかな 1 本の 線の 髪型） */
const FRONT8_SMOOTH = tagged('front', 'smoothHem');
const [FRONT8_THORN, FRONT8_THORN_DEEP] = [1.2, 2];
const FRONT8_thorns = (art) => FRONT8_hem(art).teeth.filter((t) => t.wide < FRONT8_THORN && t.depth < FRONT8_THORN_DEEP);
test('F45｜前髪AK: 流す前髪の なめらかな 下のふちから、細い 毛先が とげの ように 出ない（束の 先は ふちの 中で 終わる）。うしろ髪なし・ロング', () => {
  for (const front of FRONT8_SMOOTH) for (const back of [0, 3]) assert.deepEqual(FRONT8_thorns(FRONT8_art(front, { back })), [], `${FRONT_NAMES[front]} × うしろ髪 ${back}`);
});

test('F45｜検査が効いている 前髪AK: ふちの 下へ 1 ほど 出た 細い 先（直す前の ななめ分け・長め・ふたつ分け）は 出る', () => {
  // 直す前の 束: [前髪, 通り道, はば]
  for (const [front, spine, wide] of [
    [6, [[41, 8], [49.8, 18.3], [58.8, 29.8], [66, 42.5]], 9.1],
    [9, [[52.4, 11], [60, 29.5], [67.6, 49.4]], 9.4],
    [24, [[52.4, 11], [58.6, 29.5], [65, 45.6]], 9],
  ]) {
    const art = FRONT8_art(front);
    const tip = { k: 'p', d: FRONT8_ribbon(spine, wide, { tip: 0.1 }), f: '#333333', s: '#333333', w: 0.4 };
    assert.ok(FRONT8_thorns({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [...g.shapes, tip] } : g)) }).length, FRONT_NAMES[front]);
  }
});
