// 役割: 「形の決まり」の契約テスト。口ひげ × 口の組。口ひげの下のふちが 口の上の線に沿い、目の形・三日月の肌を残さない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/beard-lip-gap.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { BEARD_NAMES } from '../../src/core/details.ts';
import { layout } from '../../src/core/draw.ts';
import { beardFace, lipPixels, MOUTH_SIZE, withBeard } from './lib/face-beard.mjs';
import { every, RES } from './lib/face-paint.mjs';
import { DARK_AROUND, LIP_BEARDS } from './lib/face-tags.mjs';

/** 笑った口（上のふちが まん中で下がる口。左右同じ） */
const SMILES = [0, 1, 10, 19];

/** 口ひげの下のふちと 笑った口の上のふちの間に見せてよい 肌の高さの上限・口の線と 口ひげの すき間の下限（枠の座標） */
const LENS_MAX = 2.4;
const TOUCH_MIN = 0.28;

/** 口ひげと口の間: lens = 口の はばの まん中 6割で いちばん高い肌 / touch = 口の線と 口ひげが いちばん近い所 */
function lipGaps(art) {
  const { hair, lip } = lipPixels(art);
  const W = MOUTH_SIZE;
  const at = Array.from({ length: W * W }, (_, q) => q).filter(lip);
  const xs = at.map((q) => q % W);
  const [mid, half] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.max(...xs) - Math.min(...xs)) / 2];
  let lens = 0;
  for (let x = Math.ceil(mid - half * 0.6); x <= mid + half * 0.6; x++) {
    let y = 0;
    while (y < W && !lip(y * W + x)) y++;
    let up = y - 1;
    while (up >= 0 && !hair(up * W + x)) up--;
    if (y < W) lens = Math.max(lens, (y - 1 - up) / RES);
  }
  // 口より上の ひげだけ（あごひげは 数えない）
  const roof = Math.min(...at.map((q) => Math.floor(q / W)));
  const hairs = Array.from({ length: W * W }, (_, q) => q).filter((q) => hair(q) && Math.floor(q / W) < roof + 6 * RES && !hair(q + W));
  const touch = Math.min(...at.map((q) => Math.min(...hairs.map((h) => Math.hypot((q % W) - (h % W), Math.floor(q / W) - Math.floor(h / W))))));
  return { lens, touch: (touch - 1) / RES };
}

test('ひげ⑥口ひげの下のふちは、笑った口の上の線に沿う（間に 目の形の肌を あけない＝歯に見えない）・口の両はしは 口ひげに ふれない［F296］', () => {
  const bad = [];
  for (const kind of LIP_BEARDS) for (const shape of [0, 4]) for (const mouth of [...SMILES, 2, 3, 17]) for (const mouthSize of every('mouthSize')) {
    const { lens, touch } = lipGaps(beardFace({ beard: kind, shape, mouth, mouthSize }));
    if (lens > LENS_MAX) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: 間の肌が ${lens}`);
    if (touch < TOUCH_MIN) bad.push(`${BEARD_NAMES[kind]} × ${SHAPE_NAMES[shape]} × mouth ${mouth} size ${mouthSize}: 口と ${touch}`);
  }
  assert.deepEqual(bad.slice(0, 12), [], `全部で ${bad.length} 件`);
});

test('検査が効いている ひげ⑥: 下のふちが まん中で上へ切れこんだ 口ひげは 肌が目の形にあく・下げすぎた 口ひげは 口の角に ふれる［F296］', () => {
  const f = '#48352b';
  const [lipX, lipY] = [50, layout({ ...BASE, front: 0, back: 0, nose: 0 }).mouthY];
  const notched = [{ k: 'p', d: `M${lipX - 7.8} ${lipY - 1.1} Q${lipX} ${lipY - 10} ${lipX + 7.8} ${lipY - 1.1} L${lipX} ${lipY - 2.6} Z`, f }];
  assert.ok(lipGaps(withBeard([['beardLip', notched]])).lens > LENS_MAX * 1.05);
  const low = [{ k: 'p', d: `M${lipX - 7.8} ${lipY - 0.6} Q${lipX} ${lipY - 10} ${lipX + 7.8} ${lipY - 0.6} Z`, f }];
  assert.ok(lipGaps(withBeard([['beardLip', low]])).touch < TOUCH_MIN * 0.95);
});

/** 口の列ごとの、口の上のふちと すぐ上の ひげの間に 見える肌の高さ（枠の座標）。ends = 口の両はしから のぞく はばの割合 */
function skinOver(art, ends) {
  const { hair, lip } = lipPixels(art);
  const W = MOUTH_SIZE;
  const roof = [];
  for (let x = 0; x < W; x++) { let y = 0; while (y < W && !lip(y * W + x)) y++; if (y < W) roof.push([x, y]); }
  const cut = Math.round(roof.length * ends);
  return roof.slice(cut, roof.length - cut).map(([x, y]) => { let up = y - 1; while (up >= 0 && !hair(up * W + x)) up--; return (y - 1 - up) / RES; });
}

test('ひげ⑯口ひげと 口の上のふちの間は、口角の近くまで 同じくらいの細さ（左右に 明るい三日月が 残らない）・口を囲むひげは 口の上の肌が 細い線［F296］', () => {
  for (const kind of LIP_BEARDS) for (const mouth of [0, 10]) { const gaps = skinOver(beardFace({ beard: kind, mouth, hairColor: 1 }), 0.08); assert.ok(Math.max(...gaps) < 1.3, `${BEARD_NAMES[kind]} × 口 ${mouth}: ${Math.max(...gaps)}`); }
  for (const kind of DARK_AROUND) for (const mouth of [0, 1, 2, 10]) { const gaps = skinOver(beardFace({ beard: kind, mouth, hairColor: 1 }), 0.25); assert.ok(Math.max(...gaps) <= 0.25, `${BEARD_NAMES[kind]} × 口 ${mouth}: ${Math.max(...gaps)}`); }
  // 反例: 口の両わきで 早く上がる 口ひげ・口の上に 0.5 の肌を残した 囲むひげ（どちらも 口は にこ。口の上のふちは 2次の曲線）
  const { mouthY } = layout({ ...BASE, front: 0, back: 0, nose: 0 });
  const y = (v) => mouthY + v;
  const early = withBeard([['beardLip', [{ k: 'p', d: `M42 ${y(-1.6)} L45 ${y(-4)} L55 ${y(-4)} L58 ${y(-1.6)} L54 ${y(-1.4)} Q50 ${y(1.6)} 46 ${y(-1.4)} Z`, f: '#48352b' }]]]);
  assert.ok(Math.max(...skinOver(early, 0.08)) > 1.3 * 1.05, `${Math.max(...skinOver(early, 0.08))}`);
  const ring = withBeard([['beardLip', [{ k: 'p', d: `M40 ${y(-6)} L60 ${y(-6)} L60 ${y(-1.2)} L55.2 ${y(-1.2)} Q50 ${y(2.2)} 44.8 ${y(-1.2)} L40 ${y(-1.2)} Z`, f: '#48352b' }]]]);
  assert.ok(Math.max(...skinOver(ring, 0.25)) > 0.25 * 1.2, `${Math.max(...skinOver(ring, 0.25))}`);
});

test('ひげ⑳うすい口ひげも、下のふちが 口の上の線に 沿う（口角の上に 明るい三日月が 残らない）［F296］', () => {
  for (const mouth of [0, 1, 10]) { const g = skinOver(beardFace({ beard: 2, mouth, hairColor: 1 }), 0.08); assert.ok(Math.max(...g) < 1.15, `口 ${mouth}: ${Math.max(...g)}`); }
  // 反例: 口の両わきで 早く上がる 下のふち（口は にこ）
  const { mouthY } = layout({ ...BASE, front: 0, back: 0, nose: 0 });
  const y = (v) => (mouthY + v).toFixed(2);
  const early = withBeard([['beardLip', [{ k: 'p', d: `M42 ${y(-1.6)} L45 ${y(-4)} L55 ${y(-4)} L58 ${y(-1.6)} L54 ${y(-1.4)} Q50 ${y(1.6)} 46 ${y(-1.4)} Z`, f: '#48352b' }]]]);
  assert.ok(Math.max(...skinOver(early, 0.08)) > 1.15 * 1.05, `反例: 三日月 ${Math.max(...skinOver(early, 0.08))}`);
});
