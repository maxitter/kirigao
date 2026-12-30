// 役割: つんつんの外の線と額・アップバングの先
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-spike.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { dressFront } from './lib/hairBase.mjs';
import { OLD_SPIKE_DROP } from './lib/hairInner.mjs';
import { STREAK_BOX, STREAK_RES, STREAK_SIZE, streakMap } from './lib/hairStreak.mjs';

/** 髪の 外の線の、まん中からの はば（枠の座標の 高さ y。side = 1 右・-1 左） */
const outReach = (art) => {
  const map = streakMap(art);
  return (y, side) => {
    const row = Math.round((y - STREAK_BOX.y) * STREAK_RES) * STREAK_SIZE;
    for (let k = STREAK_SIZE / 2 - 1; k >= 0; k--) if (map[row + (side > 0 ? STREAK_SIZE / 2 + k : STREAK_SIZE / 2 - 1 - k)] >= 0) return k / STREAK_RES;
    return 0;
  };
};
/** つんつんの 外の線: こめかみ（高さ 37）から いちばん外の 先までの、まん中の高さで もう どれだけ 外へ 出ているか（0 = 先だけ 横へ そる・0.5 = 1 本の ななめの線） */
const SPIKE_FOOT = 37;
const spikeEarly = (art, side) => {
  const reach = outReach(art);
  let [far, tip] = [0, 0];
  for (let y = 4; y < SPIKE_FOOT; y += 0.1) if (reach(y, side) > far) [far, tip] = [reach(y, side), y];
  const foot = reach(SPIKE_FOOT, side);
  return (reach((SPIKE_FOOT + tip) / 2, side) - foot) / (far - foot);
};
const EARLY_MIN = 0.2;
test('F36｜前髪AC: つんつんの 外の線は、耳の上から いちばん外の 先まで ななめ上への 1 本の線（たての壁の 先だけ 横へ そらない）。左右・うしろ髪なしと ボブ', () => {
  for (const back of [0, 3]) for (const side of [1, -1]) {
    const early = spikeEarly(faceArt({ ...BASE, front: 14, back }), side);
    assert.ok(early > EARLY_MIN, `うしろ髪 ${back}・${side > 0 ? '右' : '左'}: ${early.toFixed(2)}`);
  }
  // 反例: 直す前の 外の線（たての壁の 先だけ 横へ 出る）
  const wall = { k: 'p', d: 'M20.8 43 C20.8 36.6 21.1 29.6 17.8 22.4 L25 25.4 L50 14 L75.2 27 L82.2 24.4 C78.9 30.2 79.2 36.6 79.2 43 L72.8 43.6 L50 28.6 L27.2 43.6 Z', f: '#333333' };
  for (const side of [1, -1]) assert.ok(spikeEarly(dressFront([wall], { fillToo: false }), side) < EARLY_MIN * 0.8, `反例 ${spikeEarly(dressFront([wall], { fillToo: false }), side)}`);
});

/** 額へ 落ちる毛: 列（x）ごとの 髪の いちばん下が、同じ生えぎわの アップバングより DRIP_MIN 下へ 出る かたまり。[幅, 長さ, 先の かたより（0 = 左右対称の 三角・0.5 = 片はしに 先）] */
const DRIP_MIN = 1;
const hemOf = (art) => {
  const map = streakMap(art);
  return Array.from({ length: 28 * STREAK_RES }, (_, i) => {
    let y = Math.round((38 - STREAK_BOX.y) * STREAK_RES);
    while (y > 0 && map[y * STREAK_SIZE + (36 - STREAK_BOX.x) * STREAK_RES + i] < 0) y--;
    return y / STREAK_RES;
  });
};
const drips = (art) => {
  const plain = hemOf(faceArt({ ...BASE, front: 13 }));
  const deep = hemOf(art).map((y, i) => y - plain[i]);
  const out = [];
  for (let i = 0; i < deep.length; i++) {
    if (deep[i] <= DRIP_MIN) continue;
    const part = deep.slice(i, deep.findIndex((v, k) => k > i && v <= DRIP_MIN));
    out.push({ wide: part.length / STREAK_RES, long: Math.max(...part) });
    i += part.length;
  }
  return out;
};
test('F38｜前髪AD: つんつんの 額へ 落ちる毛は 無い（額の まん中の 細い 髪は、生えぎわの ひび・虫に 見える。生えぎわは なめらかな 1 本の 線）', () => {
  assert.deepEqual(drips(faceArt({ ...BASE, front: 14 })), []);
  // 反例: 同じ大きさの 三角が 3 つ（直す前）
  const art = faceArt({ ...BASE, front: 13 });
  const tooth = (x) => ({ k: 'p', d: `M${x - 2.8} 28 L${x + 2.8} 28 L${x} 36.2 Z`, f: '#333333' });
  const drip = (shapes) => drips({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: [...g.shapes, ...shapes] } : g)) }).length;
  assert.equal(drip([41, 50, 59].map(tooth)), 3);
  // 反例: 片方へ 曲がった 細い 1 本（直す前）
  assert.equal(drip([{ k: 'p', d: OLD_SPIKE_DROP, f: '#333333' }]), 1);
});

/** 頭の上の 2 つの先: いちばん 高い先・谷・2 つ目の先（枠の座標の 高さ） */
const crestOf = (art) => {
  const map = streakMap(art);
  const top = Array.from({ length: 400 }, (_, i) => { let y = 0; while (y < STREAK_SIZE - 1 && map[y * STREAK_SIZE + (35 - STREAK_BOX.x) * STREAK_RES + i] < 0) y++; return y / STREAK_RES; });
  const first = top.indexOf(Math.min(...top));
  let [best, low] = [null, first];
  for (let i = first; i < top.length; i++) {
    if (top[i] > top[low]) low = i;
    if (top[low] - top[i] > 0.8 && (!best || top[i] < top[best.at])) best = { at: i, valley: top[low] };
  }
  return best && { big: best.valley - top[first], small: best.valley - top[best.at], drop: top[best.at] - top[first] };
};
const [CREST_RATIO, CREST_DROP] = [0.36, 4.6];
test('F43｜前髪AE: アップバングの 2 つの先は 大きさが はっきり ちがい、2 つ目は 低い（ねこの耳・とさかに 見えない）', () => {
  const now = crestOf(faceArt({ ...BASE, front: 13 }));
  assert.ok(now && now.small / now.big < CREST_RATIO && now.drop > CREST_DROP, JSON.stringify(now));
  // 反例: 直す前の 2 つの先
  const ears = { k: 'p', d: 'M45 12.8 C49.6 11.8 54 10.4 57.8 7.4 C57.9 9.8 58.8 11.6 60.4 12.8 C64 12.6 68 12 71.8 10.4 C71.8 13.4 72.6 16 74.2 18.4 C78 24 79.6 33.4 79.2 43 L72 43 L50 28 L28 43 L20.8 43 C20.6 32 26.4 21.6 36 16.6 C38.8 15.2 41.6 13.6 45 12.8 Z', f: '#333333' };
  const was = crestOf(dressFront([ears], { fillToo: false }));
  assert.ok(was && was.drop < CREST_DROP * 0.95, JSON.stringify(was));
});
