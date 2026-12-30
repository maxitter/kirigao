// 役割: とかした髪の筋とつなぎの紙・つんつんの額
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-flow.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every } from './lib/hairBase.mjs';
import { FRONT7_BOX, FRONT7_RES, FRONT7_SIZE, front7Tones } from './lib/hairStreak.mjs';

/**
 * 額へ 落ちる毛（枠の座標 x 38〜60 の、両がわが 肌の かたまり）を 行ごとに 見る:
 *   count = いちばん 多い行の 本数 / flare = 根もと（いちばん上の行の 0.4 下）の はば ÷ 3 下の はば（根もとが 生えぎわへ なめらかに 広がるほど 大きい。急に 出る 毛は 1 に 近い）/
 *   step = 根もとの 右のふちと、そのすぐ上の 毛束の 色の 境（1.2 上）との 横の ずれ（毛が 上の毛束の すじの 続きか）/ long = 長さ
 */
const front7Fall = (art) => {
  const { tone, hair } = front7Tones(art);
  const [x0, x1] = [(38 - FRONT7_BOX.x) * FRONT7_RES, (60 - FRONT7_BOX.x) * FRONT7_RES];
  const runs = [];
  for (let y = (18 - FRONT7_BOX.y) * FRONT7_RES; y < (42 - FRONT7_BOX.y) * FRONT7_RES; y++) {
    const list = [];
    for (let x = x0, from = -1; x < x1; x++) {
      const on = hair[y * FRONT7_SIZE + x];
      if (on && from < 0) from = x;
      if (!on && from >= 0) { if (from > x0) list.push([from, x]); from = -1; }
    }
    if (list.length) runs.push([y, list]);
  }
  if (!runs.length) return { count: 0, flare: 0, step: 99, long: 0 };
  const top = runs[0][0];
  const row = (dy) => runs.find(([y]) => y >= top + dy * FRONT7_RES)?.[1] ?? [[0, 0]];
  const wide = ([a, b]) => (b - a) / FRONT7_RES;
  const [root] = row(0.4);
  const above = (top - 1.2 * FRONT7_RES) * FRONT7_SIZE;
  let step = 99;
  for (let x = x0; x < x1; x++) if (tone[above + x] !== tone[above + x - 1]) step = Math.min(step, Math.abs(x - root[1]) / FRONT7_RES);
  return { count: Math.max(...runs.map(([, l]) => l.length)), flare: wide(root) / Math.max(0.1, wide(row(3)[0])), step, long: (runs.at(-1)[0] - top) / FRONT7_RES };
};
test('F38｜前髪AI: つんつんの 額へ、髪の色の 細い かたまりは 1 つも 出ない（牙・つめ・ひびに 見えない）。うしろ髪なし・ボブ・ロング × 輪郭の全部', () => {
  const bad = [];
  for (const back of [0, 3, 7]) for (const shape of every('shape')) {
    const f = front7Fall(faceArt({ ...BASE, front: 14, back, shape }));
    if (f.count) bad.push(`うしろ髪 ${back}・輪郭 ${shape}: ${JSON.stringify(f)}`);
  }
  assert.deepEqual(bad, []);
});

test('F38｜検査が効いている 前髪AI: なめらかな 生えぎわから 急に 出る 同じ向きの かぎ形 2 本・毛束の すじから 続く 1 本（どちらも 直す前の形）は 出る', () => {
  const art = faceArt({ ...BASE, front: 13 });
  const add = (...shapes) => front7Fall({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [...g.shapes, ...shapes] } : g)) }).count;
  const hook = (a, b, x, y) => ({ k: 'p', d: `M${a} 28 L${a} 30 Q${a - 1.4} 34.6 ${x} ${y} Q${b - 0.8} 34.6 ${b} 30 L${b} 28 Z`, f: '#777777' });
  assert.equal(add(hook(48.4, 45, 41.8, 37), hook(54.4, 52, 50.6, 35.2)), 2);
  assert.equal(add({ k: 'p', d: 'M50.2 30.81 C50.1 33.4 49 36.6 46.4 39 C47.9 36 48.6 30.6 42 31.5 L44 28 L50 28 Z', f: '#777777' }), 1);
});
