// 役割: 毛先が額に落ちる前髪は、下のふちが毛束の先でできる
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-tuft.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ribbon as FRONT8_ribbon, sym } from '../../src/core/geom.ts';
import { coversEars } from '../../src/core/hairBack.ts';
import { FRONT_NAMES, TOP as FRONT8_TOP } from '../../src/core/hairFront.ts';
import { every } from './lib/hairBase.mjs';
import { FRONT8_TUFTED, FRONT8_art, FRONT8_hem } from './lib/hairTuft.mjs';

/**
 * くし・のこぎり・ひも に 見える（どれか 1 つで 違反）。毛先（深さ 1 以上）が 3 つ 以上 並ぶ 前髪だけを 見る:
 *   細い … 毛先の はばの まん中の値が FRONT8_WIDE より せまい（直す前の 6 種 1.0〜2.6・いま 3.5〜5.0）
 *   線 … 深い 毛先（FRONT8_DEEP 以上）が 3 つ 以上で、谷が なめらかな 線に 並ぶ（残りが FRONT8_LINE より 小さい。直す前の ギザギザ・ベリーショート・顔まわり・ツイストパーマ 0.07〜0.18・いま 2.1〜3.9）
 *   多い … 毛先が 5 つを こえる（直す前 5〜9・いま 3〜5）
 */
const [FRONT8_WIDE, FRONT8_DEEP, FRONT8_LINE, FRONT8_MANY] = [3.05, 3.5, 1, 5];
const FRONT8_comb = (art) => {
  const { teeth, line } = FRONT8_hem(art);
  const real = teeth.filter((t) => t.depth >= 1);
  if (real.length < 3) return [];
  const wide = real.map((t) => t.wide).sort((a, b) => a - b)[real.length >> 1];
  return [
    ...(wide < FRONT8_WIDE ? [`細い ${wide.toFixed(1)}`] : []),
    ...(real.filter((t) => t.depth >= FRONT8_DEEP).length >= 3 && line < FRONT8_LINE ? [`線 ${line.toFixed(2)}`] : []),
    ...(real.length > FRONT8_MANY ? [`多い ${real.length}`] : []),
  ];
};
test('F44｜前髪AJ: 毛先が 額に 落ちる 前髪は、下のふちが 毛束の 先で できる（なめらかな 生えぎわの 線の 下に 細い 毛先だけが 並ぶ くし・のこぎり・ひもに しない。前髪の全部 × うしろ髪なし・ロング ＋ 6 種 × 輪郭の全部・横をおろした うしろ髪の全部）', () => {
  const bad = [];
  const look = (front, more) => { for (const why of FRONT8_comb(FRONT8_art(front, more))) bad.push(`${FRONT_NAMES[front]} ${JSON.stringify(more)}: ${why}`); };
  for (const front of every('front')) for (const back of [0, 3]) look(front, { back });
  for (const front of FRONT8_TUFTED) {
    for (const shape of every('shape')) look(front, { shape });
    for (const back of every('back').filter((k) => coversEars(k))) look(front, { back });
  }
  assert.deepEqual(bad, []);
});

/** 直す前の 形: なめらかな 下のふちの 土台 [生えぎわの 線（右半分）] ＋ 別の紙の 細い 毛先 [通り道, 太さ] */
const FRONT8_at = (x, k) => 50 + (x - 50) * k;
const FRONT8_arc = (x) => 43.4 + ((x - 50) / 24) ** 2 * 2.6;
const FRONT8_OLD = {
  2: ['C72.4 39.6 70.4 34.6 66 32 C61.4 29.4 56 28.6 50 28.6', [[31.5, 38.4], [68.8, 41.2], [38, 41.4], [62.4, 38.2], [44.6, 38.6], [56.4, 41], [50.4, 38]].map(([x, y]) => [[[FRONT8_at(x, 0.3), 11], [FRONT8_at(x, 0.72), 21], [FRONT8_at(x, 0.97), y - 7], [x, y]], 8.2])],
  12: ['C73.4 41 71 35 66.6 32.4 C62 30 56 29.2 50 29.2', [[30.6, 42.6, 3], [34.6, 46, 4.6], [40.6, 44.4, 2.8], [43.4, 47, 4.8], [50.6, 45.2, 3], [53.8, 47.2, 5], [60.4, 44, 2.8], [65.4, 46.4, 4.6], [69.2, 42.8, 3]].map(([x, y, w]) => [[[FRONT8_at(x, 0.3), 11], [FRONT8_at(x, 0.8), 24], [FRONT8_at(x, 1.04), y - 9], [x + (x < 50 ? 0.9 : -0.9), y]], w])],
  19: ['C73.8 44 72 41.4 68.4 40.4 C62.4 38.8 56 38.4 50 38.4', [[27.6, 44.6], [72.6, 45.8], [34, 46.2], [66.8, 43.4], [40.4, 42.8], [60, 46.4], [47, 46], [53.8, 42.6]].map(([x, y]) => [[[FRONT8_at(x, 0.3), 11], [FRONT8_at(x, 0.72), 21], [FRONT8_at(x, 0.97), y - 7], [x, y]], 8.8])],
  26: ['C71.6 37.6 70 32.6 65.6 29.8 C61.2 27.2 56 26.4 50 26.4', [[30.8, 33.4], [69.4, 33], [34.4, 32], [65.8, 33.6], [38.2, 32.8], [62, 31.4], [42, 31.4], [58, 33], [46, 32.8], [54, 31.4], [50, 32.4]].map(([x, y]) => [[[FRONT8_at(x, 0.34), 11], [FRONT8_at(x, 0.74), 20], [FRONT8_at(x, 0.97), y - 6], [x, y]], 5.2])],
  33: ['C73.8 42 71.6 38 67 36.8 C62 35.6 56 35.2 50 35.2', [29.6, 36.4, 43.2, 50, 56.8, 63.6, 70.4].map((x, i) => [[[FRONT8_at(x, 0.2), 11], [FRONT8_at(x, 0.74), 21.6], [FRONT8_at(x, 0.97), 31.6], [x, FRONT8_arc(x) + (i % 2 ? 0.5 : -0.5)]], 6.2])],
  34: ['C72.6 41.4 71 38.6 67 37.6 C62 36.6 56 36.4 50 36.4', [[27, 44.4, -1.5], [33.6, 42.6, 1.5], [39.8, 45.6, -1.5], [46.6, 42.4, 1.5], [54, 45, -1.5], [60.4, 42, 1.5], [66.6, 45.4, -1.5], [73, 43.4, 1.5]].map(([x, y, sway]) => [Array.from({ length: 6 }, (_, k) => [FRONT8_at(x, 0.35 + 0.13 * k) + (k === 0 ? 0 : k % 2 ? sway : -sway), 8 + ((y - 8) * k) / 5]), 6.6])],
};
const FRONT8_oldArt = (front) => {
  const [inner, tips] = FRONT8_OLD[front];
  const c = '#333333';
  const plate = { k: 'p', d: sym(`${FRONT8_TOP} C79.1 45.2 78 47.4 76.2 49.2 C74.4 48 73 46 72.8 43.6 ${inner}`), f: c, s: c, w: 1.2 };
  const art = FRONT8_art(front);
  const free = tips.map(([spine, w]) => ({ k: 'p', d: FRONT8_ribbon(spine, w, { root: 0.5, tip: 0.06 }), f: c, s: c, w: 0.4 }));
  const swap = { hairFill: [plate], hairFront: [plate], hairFrontFlow: [], hairFrontFree: free };
  return { ...art, groups: art.groups.map((g) => (swap[g.key] ? { ...g, shapes: swap[g.key] } : g)) };
};
test('F44｜検査が効いている 前髪AJ: 直す前の 6 種（なめらかな 下のふちの 土台 ＋ 細い 毛先の 紙）は、どれも くしと 出る・土台の 線が 見えている', () => {
  for (const front of FRONT8_TUFTED) {
    const old = FRONT8_oldArt(front);
    assert.ok(FRONT8_comb(old).length, `${FRONT_NAMES[front]}: ${JSON.stringify(FRONT8_hem(old))}`);
    assert.ok(FRONT8_hem(old).behind > 0.1, `${FRONT_NAMES[front]}: ${FRONT8_hem(old).behind}`);
  }
});

test('F44｜検査が効いている 前髪AJ: 太い 束でも、同じ深さの 切れこみが 1 本の 弧に そろうと 出る。ふぞろいなら 出ない', () => {
  const teeth = (dips) => {
    const tips = dips.slice(1).map((d, i) => `L${(dips[i][0] + d[0]) / 2 + 1} ${i % 2 ? 43 : 42} L${d.join(' ')}`).join(' ');
    return { ...FRONT8_oldArt(2), groups: FRONT8_oldArt(2).groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [{ k: 'p', d: `M22 12 L22 47 L29 47 L${dips[0].join(' ')} ${tips} L71 47 L78 47 L78 12 Z`, f: '#333333' }] } : g)) };
  };
  assert.match(FRONT8_comb(teeth([[30, 36], [40, 35], [50, 34.6], [60, 35], [70, 36]])).join(), /線/);
  assert.deepEqual(FRONT8_comb(teeth([[30, 38], [38, 32], [50, 38], [59, 31], [70, 37]])), []);
});
