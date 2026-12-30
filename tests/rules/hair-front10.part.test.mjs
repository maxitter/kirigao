// 役割: 前髪の見え方（シースルー・アシメ・センターパート）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front10.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { every } from './lib/hairBase.mjs';
import { FRONT10_EYES, FRONT10_RES, FRONT10_WAS20, FRONT10_art, FRONT10_hem, FRONT10_isHair, FRONT10_over, FRONT10_was, FRONT10_with } from './lib/hairFront10.mjs';

/**
 * シースルーの 束: 額の 肌に 左右を はさまれた 髪を、先から 上へ 1 行ずつ たどる（太い 面に つながった 所が 根もと）。
 *   slim … はば ÷ となりの すき間の はば（左右の 平均）。高さは、すき間の 上のはし（まん中の値）〜 いちばん低い 先 の まん中
 *   ends … 両はしの すき間（はしの束と 横の髪の 間）の はば。せまいと とがりに 見える（直す前 2.4・2.75 → 今 3.4・3.1）
 *   束ごとに tip … 先（1.2 上）の はば ÷ まん中の はば／root … 根もと（先から 3/4）の はば ÷ まん中の はば／fat … いちばん 太い 所（0 先 〜 1 根もと。根もとの 1/4 は 見ない）
 *   測った数（きば → 指 → 今）: slim 1.4〜3.9 → 2.2〜2.8 → 0.90〜1.16／tip 0.24〜0.36 → 0.43〜0.46 → 0.36〜0.39／root 1.44〜1.52 → 1.11〜1.21 → 1.04〜1.22
 */
const FRONT10_WISP = { slim: 1.3, tip: 0.5, root: 1.3, fat: 1 / 3, end: 3 };
const FRONT10_wisps = (art) => {
  const p = paint(art, FRONT10_RES);
  const [from, to] = [28 * FRONT10_RES, 72 * FRONT10_RES];
  const key = (x, y) => p.keys[p.top[y * p.size + x]];
  const line = (y, want) => {
    const out = [];
    let start = -1;
    for (let x = from; x <= to; x++) {
      const on = x < to && want(key(x, y));
      if (on && start < 0) start = x;
      if (!on && start >= 0) { out.push([start, x]); start = -1; }
    }
    return out;
  };
  const locks = (y) => line(y, FRONT10_isHair).filter(([a, b]) => a > from && b < to && key(a - 1, y) === 'head' && key(b, y) === 'head');
  const list = [];
  for (let y = 52 * FRONT10_RES; y > 10 * FRONT10_RES; y--) {
    const row = locks(y);
    for (const s of list.filter((one) => one.open)) {
      const [a, b] = s.rows.at(-1);
      const next = row.find(([c, d]) => c < b && d > a);
      if (next) s.rows.push(next);
      else s.open = false;
    }
    for (const one of row) if (!list.some((s) => s.open && s.rows.at(-1) === one)) list.push({ y, rows: [one], open: true });
  }
  const found = list.filter((s) => s.rows.length >= 4 * FRONT10_RES);
  if (!found.length) return { slim: [], ends: [], locks: [] };
  const roofs = found.map((s) => s.y - s.rows.length).sort((a, b) => a - b);
  const mid = Math.round((roofs[Math.floor(roofs.length / 2)] + Math.max(...found.map((s) => s.y))) / 2);
  const skin = line(mid, (k) => k === 'head');
  const wide = ([a, b]) => b - a;
  return {
    slim: locks(mid).map(([a, b]) => { const near = skin.filter((g) => g[1] === a || g[0] === b).map(wide); return ((b - a) * near.length) / near.reduce((m, n) => m + n, 0); }),
    ends: [skin[0], skin.at(-1)].map((g) => (g ? wide(g) / FRONT10_RES : 0)),
    locks: found.map(({ rows }) => {
      const at = (k) => wide(rows[Math.min(rows.length - 1, Math.round(k))]);
      const half = at(rows.length / 2);
      const all = rows.slice(0, Math.floor(rows.length * 0.75)).map(wide);
      return { tip: at(1.2 * FRONT10_RES) / half, root: at(rows.length * 0.75) / half, fat: all.indexOf(Math.max(...all)) / rows.length };
    }),
  };
};
const FRONT10_wispFaults = ({ slim, ends, locks }) => [
  ...(locks.length < 5 || locks.length > 7 ? [`束 ${locks.length} 本`] : []),
  ...(slim.some((v) => v > FRONT10_WISP.slim) ? ['束が すき間より 太い'] : []),
  ...(ends.some((v) => v < FRONT10_WISP.end) ? ['両はしが 細い とがり'] : []),
  ...(locks.some((s) => s.tip > FRONT10_WISP.tip) ? ['先が 太い'] : []),
  ...(locks.some((s) => s.root > FRONT10_WISP.root) ? ['根もとから 細る 三角'] : []),
  ...(locks.some((s) => s.fat < FRONT10_WISP.fat) ? ['先の 近くが いちばん 太い'] : []),
];
test('F22｜FRONT10 シースルー: 束は すき間より 細い（1.3 倍まで）・先は まん中の 半分より 細い・根もとは まん中の 1.3 倍まで（三角で ない）・いちばん 太い 所が 下の 3 分の 1 に 無い（しずくで ない）。うしろ髪 3 種 × 輪郭 3 種', () => {
  for (const back of [0, 3, 6]) for (const shape of [0, 2, 4]) {
    const seen = FRONT10_wisps(FRONT10_art(12, { back, shape }));
    assert.deepEqual(FRONT10_wispFaults(seen), [], `うしろ髪 ${back} × 輪郭 ${shape}: ${JSON.stringify(seen)}`);
  }
});

/** 直す前の シースルー（2 回分）: きば（根もとが 太く 先へ まっすぐ 細る 三角）・指（同じ はばの 帯 ＋ 丸い 先） */
const FRONT10_FANGS = 'M40 11C36.67 11.5 24.17 11.17 20 14C15.83 16.83 15.07 24 15 28C14.93 32 17.93 35.67 19.6 38C21.27 40.33 24.1 41.33 25 42 L25 42C25.57 41.63 27.67 40.6 28.4 39.8C29.13 39 29.23 37.63 29.4 37.2 Q31.9 41.93 35.6 45.8 Q35.95 42.23 37 38.8 Q39.41 43.42 43 47.2 Q43.81 39.14 46.2 31.4 Q48.02 38.79 51.8 45.4 Q52.11 41.43 53.2 37.6 Q55.74 42.75 59.6 47 Q60.39 39.75 62.6 32.8 Q64.35 39.26 67.8 45 Q68.72 41.07 70.4 37.4 L75 42C75.9 41.33 78.73 40.33 80.4 38C82.07 35.67 85.07 32 85 28C84.93 24 84.17 16.83 80 14C75.83 11.17 63.33 11.5 60 11 Z';
const FRONT10_FINGERS = 'M40 11C36.67 11.5 24.17 11.17 20 14C15.83 16.83 15.07 24 15 28C14.93 32 17.93 35 19.6 38C21.27 41 24.1 44.67 25 46 L25 46C25.33 45.77 26.43 45.2 27 44.6C27.57 44 28.17 42.77 28.4 42.4 C30 45.28 30.45 45.63 33.05 45.98 Q34.3 46.45 34.4 44.9 C34.4 33 36.4 29.6 35.8 28 C35.2 29.6 37.4 33 37.4 39 C37.4 43.2 39.75 45.88 41.25 46.98 Q42.5 47.45 42.6 45.9 C42.6 30.8 44.3 27.4 43.7 25.8 C43.1 27.4 45 30.8 45 37.6 C45 41.8 47.75 44.48 49.25 45.58 Q50.5 46.05 50.6 44.5 C50.6 34.4 52.9 31 52.3 29.4 C51.7 31 54.4 34.4 54.4 46.3 Q54.5 47.85 55.75 47.38 C57.25 46.28 59.4 43.6 59.4 39.4 C59.4 32 61.6 28.6 61 27 C60.4 28.6 62.8 32 62.8 44.7 Q62.9 46.25 64.15 45.78 C66.75 45.43 70.2 45.36 71.8 43.2 L75 46C75.9 44.67 78.73 41 80.4 38C82.07 35 85.07 32 85 28C84.93 24 84.17 16.83 80 14C75.83 11.17 63.33 11.5 60 11 Z';
test('F22｜検査が効いている FRONT10 シースルー: 直す前の 指・その前の きば・細い 三角の 列・先の ふくらんだ しずくの 列は 出る', () => {
  const say = (...paths) => FRONT10_wispFaults(FRONT10_wisps(FRONT10_with(17, ...paths)));
  assert.ok(say(FRONT10_FINGERS).includes('束が すき間より 太い'), `${say(FRONT10_FINGERS)}`);
  assert.ok(say(FRONT10_FINGERS).includes('両はしが 細い とがり'), `${say(FRONT10_FINGERS)}`);
  assert.ok(say(FRONT10_FANGS).includes('根もとから 細る 三角'), `${say(FRONT10_FANGS)}`);
  const row = (one) => [34, 41, 48, 55, 62].map(one);
  assert.deepEqual(say(...row((x) => `M${x} 20 L${x + 5} 20 L${x + 2.6} 46 L${x + 2.4} 46 Z`)), ['根もとから 細る 三角']);
  assert.deepEqual(say(...row((x) => `M${x + 1.5} 20 L${x + 3} 20 L${x + 3.2} 38 Q${x + 5} 46 ${x + 2.5} 46.4 Q${x - 0.5} 46 ${x + 1.3} 38 Z`)), ['先が 太い', '先の 近くが いちばん 太い']);
});

/**
 * アシメ: 短い側（額の まん中より 左の、いちばん 高い 下のふち）と 長い側の 先（目じりの 外）の 高さの 差。
 *   測った数（直す前 → 今）: 差 17.4 → 30.1（ながし前髪 14.8・ななめ分け 12.3）／先の 高さ 46.4 → 54.4（目の まん中は 50.4）／目に かかる 面積 0
 */
const [FRONT10_DROP, FRONT10_LONG] = [26, 50.4];
const FRONT10_slant = (art) => {
  const p = paint(art, FRONT10_RES);
  const hem = (from, to) => Array.from({ length: (to - from) * 4 }, (_, i) => FRONT10_hem(p, from + i / 4));
  const [short, long] = [Math.min(...hem(34, 50)), Math.max(...hem(63, 70))];
  return { short, long, drop: long - short };
};
test('F50｜FRONT10 アシメ: 左右の 長さの 差が 大きい（短い側は 額が 見える・長い側は 目じりの 高さまで）。長い側は 目に かからない（目の 種類の全部・大きさと 間の はし）', () => {
  for (const back of [0, 3, 6]) {
    const { long, drop } = FRONT10_slant(FRONT10_art(20, { back }));
    assert.ok(drop >= FRONT10_DROP && long >= FRONT10_LONG, `うしろ髪 ${back}: 差 ${drop}・先 ${long}`);
  }
  const eyes = [...every('eye').map((eye) => ({ eye })), { eyeSize: 6 }, { eyeGap: 6 }];
  for (const more of eyes) assert.ok(FRONT10_over(FRONT10_art(20, more), FRONT10_EYES) < 0.1, JSON.stringify(more));
});

test('F50｜検査が効いている FRONT10 アシメ: 直す前の アシメ・ながし前髪・ななめ分けは、差が 足りない。目の上まで 下りる 束は 目に かかる', () => {
  for (const art of [FRONT10_was(21, FRONT10_WAS20), FRONT10_art(21), FRONT10_art(6)]) assert.ok(FRONT10_slant(art).drop < FRONT10_DROP * 0.85, JSON.stringify(FRONT10_slant(art)));
  assert.ok(FRONT10_over(FRONT10_with(20, 'M54 30 L58 50 L62 57 L74 50 L74 30 Z'), FRONT10_EYES) > 3);
});
