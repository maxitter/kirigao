// 役割: とかした髪の筋・頭のまん中の色の境
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-streak.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { every } from './lib/hairBase.mjs';
import { STREAK_BOX, STREAK_RES, STREAK_SIZE, streakMap } from './lib/hairStreak.mjs';

/** 筋が 頭の輪郭の すぐ内（RIM_IN 下）を 横切る 長さの いちばん 長い物（四角く 切れた 帯の はし）。from = 見はじめる x（枠の座標） */
const RIM_IN = 1.5;
const rimRun = (map, from) => {
  let [most, run] = [0, 0];
  for (let x = Math.round((from - STREAK_BOX.x) * STREAK_RES); x < (74 - STREAK_BOX.x) * STREAK_RES; x++) {
    let y = 0;
    while (y < STREAK_SIZE - 1 && map[y * STREAK_SIZE + x] < 0) y++;
    run = map[Math.min(STREAK_SIZE - 1, y + RIM_IN * STREAK_RES) * STREAK_SIZE + x] === 1 ? run + 1 : 0;
    most = Math.max(most, run);
  }
  return most / STREAK_RES;
};
/** 筋の ふち（明るい所と 髪の色の 境）の、高さ BEND_ROWS の間の 曲がり（弦からの はなれ）の いちばん 小さい物。まっすぐな 帯は 0 に 近い */
const BEND_ROWS = 7;
const leastBend = (map, from) => {
  const n = BEND_ROWS * STREAK_RES;
  const edges = Array.from({ length: STREAK_SIZE }, (_, y) => {
    const xs = [];
    for (let x = Math.round((from - STREAK_BOX.x) * STREAK_RES); x < STREAK_SIZE; x++) {
      const [a, b] = [map[y * STREAK_SIZE + x - 1], map[y * STREAK_SIZE + x]];
      if (a >= 0 && b >= 0 && a !== b) xs.push([x, b]);
    }
    return xs;
  });
  let least = Infinity;
  for (let y = 0; y + n < STREAK_SIZE; y += 3) for (const [start, side] of edges[y]) {
    const line = [start];
    for (let k = 1; k <= n; k++) {
      const next = edges[y + k].filter(([, s]) => s === side).map(([x]) => x).sort((p, q) => Math.abs(p - line.at(-1)) - Math.abs(q - line.at(-1)))[0];
      if (next === undefined || Math.abs(next - line.at(-1)) > 4) break;
      line.push(next);
    }
    if (line.length <= n) continue;
    const lean = (line[n] - line[0]) / n;
    least = Math.min(least, Math.max(...line.map((x, k) => Math.abs(x - line[0] - lean * k))) / Math.hypot(1, lean) / STREAK_RES);
  }
  return least;
};
const [RIM_RUN_MAX, BEND_LEAST] = [2, 0.17];
/** [前髪, ふちの 曲がりも 見るか]。上の毛先へ 立ち上がる アップバングと、右へ 長く流す かきあげは、切れはしだけを 見る */
const COMBED_LOOK = [[13, false], [15, true], [16, true], [17, true], [35, false]];
const LOOK_FROM = 20;
const seenStreaks = (map) => map.reduce((n, v) => n + (v === 1 ? 1 : 0), 0) / STREAK_RES ** 2;
test('F40｜前髪AA: とかした髪の 筋は、頭の丸みに沿って 曲がり、頭の輪郭の手前で とがって 消える（ガラスに 映った光・帽子の しまに 見えない。とかし上げた 5 種 × うしろ髪なし・ボブ ＋ 前髪なし × うしろ髪の全部）', () => {
  const bad = [];
  const look = (face, arcs) => {
    const map = streakMap(faceArt({ ...BASE, ...face }));
    const [cut, bend] = [rimRun(map, LOOK_FROM), arcs ? leastBend(map, LOOK_FROM) : 1];
    if (!(seenStreaks(map) > 20)) bad.push(`${JSON.stringify(face)}: 筋が 見えない`);
    if (cut > RIM_RUN_MAX || bend < BEND_LEAST) bad.push(`${JSON.stringify(face)}: 切れはし ${cut.toFixed(2)}・曲がり ${bend.toFixed(2)}`);
  };
  for (const [front, arcs] of COMBED_LOOK) for (const back of [0, 3]) look({ front, back }, arcs);
  for (const back of every('back').filter((k) => ![0, 18, 19, 24].includes(k))) look({ front: 0, back }, true);
  assert.deepEqual(bad, []);
});

/** 前髪の 筋だけを 差しかえた絵 */
const withStreaks = (kind, d) => {
  const art = faceArt({ ...BASE, front: kind, back: 0 });
  const own = art.groups.find((g) => g.key === 'hairFront').shapes[0].f;
  return { ...art, groups: art.groups.map((g) => (g.key !== 'hairFrontFree' ? g : { ...g, shapes: [...g.shapes.filter((s) => s.f === own), { k: 'p', d, f: '#777777', s: '#777777', w: 0.4, lift: 0 }] })) };
};
test('F40｜検査が効いている 前髪AA: まっすぐな くさび（直す前の オールバックの 筋）は、切れはしも 曲がりも 出る。両はしが とがって 曲がった 筋は 出ない', () => {
  const wedge = streakMap(withStreaks(15, 'M41.6 31 L45 31 L43 12 L38 12 Z M56 31 L65 32 L72 12 L57 12 Z'));
  assert.ok(rimRun(wedge, 20) > RIM_RUN_MAX * 1.5 && leastBend(wedge, 20) < BEND_LEAST * 0.7, `${rimRun(wedge, 20)}・${leastBend(wedge, 20)}`);
  const bow = streakMap(withStreaks(15, 'M36 32 Q34 22 48 18 Q30 20 30 36 Z'));
  assert.ok(rimRun(bow, 20) <= RIM_RUN_MAX && leastBend(bow, 20) > BEND_LEAST, `${rimRun(bow, 20)}・${leastBend(bow, 20)}`);
});

/** 明るい所と 髪の色の 差・まん中（枠の座標 44〜56）に たての 境が 続く 長さ */
const midEdge = (map) => {
  let most = 0;
  for (let c = (44 - STREAK_BOX.x) * STREAK_RES; c < (56 - STREAK_BOX.x) * STREAK_RES; c += 5) {
    let run = 0;
    for (let y = 0; y < STREAK_SIZE; y++) {
      const cross = [0, 1, 2, 3, 4].some((k) => { const [a, b] = [map[y * STREAK_SIZE + c + k - 1], map[y * STREAK_SIZE + c + k]]; return a >= 0 && b >= 0 && a !== b; });
      run = cross ? run + 1 : 0;
      most = Math.max(most, run);
    }
  }
  return most / STREAK_RES;
};
const MID_EDGE_MAX = 6;
test('F41｜前髪AB: オールバック・M字・おでこ広めの 頭の まん中に、たての まっすぐな 色の 境が 無い（前髪なし × うしろ髪あり も 同じ絵）・左右で 同じ筋が 並ばない', () => {
  const same = (map) => { let [both, any] = [0, 0]; for (let y = 0; y < STREAK_SIZE; y++) for (let x = 0; x < STREAK_SIZE / 2; x++) { const [a, b] = [map[y * STREAK_SIZE + x] === 1, map[y * STREAK_SIZE + STREAK_SIZE - 1 - x] === 1]; if (a || b) any++; if (a && b) both++; } return both / any; };
  for (const face of [{ front: 15 }, { front: 16 }, { front: 17 }, { front: 0, back: 7 }]) {
    const map = streakMap(faceArt({ ...BASE, ...face }));
    assert.ok(midEdge(map) < MID_EDGE_MAX, `${JSON.stringify(face)}: たての境 ${midEdge(map).toFixed(1)}`);
    assert.ok(same(map) < 0.7, `${JSON.stringify(face)}: 左右の 重なり ${same(map).toFixed(2)}`);
  }
  // 反例: まん中の 少し右から 広い 中間の色（直す前の オールバック）・左右対称の 同じ筋 4 本（直す前の おでこ広め）
  const panel = streakMap(withStreaks(15, 'M51.6 31.4 L64 32 L70 12 L51.6 12 Z'));
  assert.ok(midEdge(panel) > MID_EDGE_MAX * 1.5, `反例の境 ${midEdge(panel)}`);
  const pairs = streakMap(withStreaks(17, 'M40 28 L44 27 L45 12 L38 12 Z M60 28 L56 27 L55 12 L62 12 Z M30 36 L34 32 L28 18 L22 26 Z M70 36 L66 32 L72 18 L78 26 Z'));
  assert.ok(same(pairs) > 0.9, `反例の 重なり ${same(pairs)}`);
});
