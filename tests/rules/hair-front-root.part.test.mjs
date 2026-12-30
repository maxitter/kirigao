// 役割: とかし上げた髪の生えぎわ・毛先がつなぎの紙で切れない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-root.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { frontFlow } from '../../src/core/hairFlow.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { TONE_C, TONE_L, dressFront, every } from './lib/hairBase.mjs';
import { insideLoop, windsIn } from './lib/hairInner.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 前髪M: とかし上げた髪の 生えぎわの まん中（枠の座標 38〜62）で、となりの列（1/8）との 高さの差の上限。根もとの切り口が 1本の線の上に ならぶ */
const COMBED = tagged('front', 'evenRoot');
const STEP_RES = 8;
const STEP_MAX = 0.3;
const stepOf = (art) => {
  const box = { x: 0, y: 0, span: 100 };
  const mask = new Uint8Array((100 * STEP_RES) ** 2);
  for (const g of art.groups) {
    if (!['hairFrontFlow', 'hairFrontFree', 'hairFront'].includes(g.key)) continue;
    const clip = g.mask ? raster([g.mask], g.t, STEP_RES, box) : null;
    raster(g.shapes, g.t, STEP_RES, box).forEach((v, q) => { if (v && (!clip || clip[q])) mask[q] = 1; });
  }
  const low = [];
  for (let x = 38 * STEP_RES; x < 62 * STEP_RES; x++) {
    let y = 55 * STEP_RES;
    while (y > 0 && !mask[y * 100 * STEP_RES + x]) y--;
    low.push(y / STEP_RES);
  }
  return Math.max(...low.slice(1).map((y, i) => Math.abs(y - low[i])));
};
test('F28｜前髪M: とかし上げた髪（アップバング・オールバック・おでこ広め）の 生えぎわに、毛束の つぎ目の 段が 無い', () => {
  for (const kind of COMBED) {
    const step = stepOf(faceArt({ ...BASE, front: kind, back: 0 }));
    assert.ok(step <= STEP_MAX, `${FRONT_NAMES[kind]}: 段 ${step}`);
  }
});

test('F28｜検査が効いている 前髪M: 根もとの高さが そろわない毛束は、段として出る', () => {
  const strips = [[36, 30], [45, 30.8], [54, 30]].map(([x, y]) => ({ k: 'p', d: `M${x} 14 H${x + 10} V${y} H${x} Z`, f: '#333333' }));
  assert.ok(stepOf(dressFront(strips)) > STEP_MAX * 1.5, `段を 見のがす ${stepOf(dressFront(strips))}`);
});

/**
 * 前髪O: 横をおろした うしろ髪と 重ねるとき、前髪の毛先（影のある紙の いちばん下の点）が、上にのる 影なしの紙（つなぎ）で ななめに 切れない。
 *   見るのは、つなぎの紙と 明るさが ちがう紙だけ（同じ明るさなら 切り口は見えない）。毛先の 少し上（TIP_ROOM）が つなぎの紙の中なら 切れている（横の髪の下に もぐる 切りそろえた帯の はしは、もともと 見えないので 数えない）
 */
const TIP_ROOM = 0.6;
const FRONT8_lowest = (loop) => loop.reduce((a, b) => (b[1] > a[1] ? b : a));
const cutTips = (shapes) => shapes.flatMap((s, i) => {
  if (s.k !== 'p' || s.lift === 0) return [];
  return pathPoints(s.d, 12).flatMap((loop) => {
    const [x, y] = FRONT8_lowest(loop);
    // 同じ毛先を もう 1 度 重ねている紙（影の無い写し・色ちがいの毛束）が あれば、その 上に のる紙だけを 見る
    const again = shapes.findLastIndex((c, j) => j >= i && c.k === 'p' && pathPoints(c.d, 12).some((l) => Math.hypot(FRONT8_lowest(l)[0] - x, FRONT8_lowest(l)[1] - y) < 0.1));
    const above = shapes.slice(again + 1).filter((c) => c.k === 'p' && pathPoints(c.d, 12).some((l) => insideLoop(l, x, y - TIP_ROOM)));
    const over = above.some((c) => c.lift === 0 && c.f !== s.f) && above.every((c) => c.lift === 0);
    return over ? [`(${x.toFixed(1)}, ${y.toFixed(1)})`] : [];
  });
});
/** とかし上げた髪は、毛束が 生えぎわから 上へ立つ（いちばん下は 毛先でなく 根もと） */
const ROOTS_DOWN = [0, ...tagged('front', 'combed')];
test('F61｜前髪O: 横をおろした うしろ髪と 重ねても、前髪の毛先が つなぎの紙で 切れない（とかし上げた髪のほかの 前髪の全部）', () => {
  const bad = every('front').filter((k) => !ROOTS_DOWN.includes(k)).flatMap((front) => {
    const tips = cutTips(faceArt({ ...BASE, front, back: 3 }).groups.find((g) => g.key === 'hairFrontFree')?.shapes ?? []);
    return tips.length ? [`${FRONT_NAMES[front]}（front ${front}）: ${tips.join(' ')}`] : [];
  });
  assert.deepEqual(bad, []);
});

test('F61｜検査が効いている 前髪O: 毛先の上に つなぎの紙を のせると 出る。毛先の下に 敷けば 出ない', () => {
  const tip = { k: 'p', d: 'M66 20 L76 20 L75 46 Z', f: '#555555' };
  const cover = { k: 'p', d: 'M70 40 H80 V58 H70 Z', f: '#333333', lift: 0 };
  assert.equal(cutTips([tip, cover]).length, 1);
  assert.equal(cutTips([cover, tip]).length, 0);
  // 毛束の影の紙 → つなぎの紙 → 同じ毛先の 影の無い紙 なら 切れない。つなぎの紙が いちばん上なら 切れる
  const flat = { ...tip, f: '#777777', lift: 0 };
  assert.equal(cutTips([tip, cover, flat]).length, 0);
  assert.equal(cutTips([tip, flat, cover]).length, 1);
});

/**
 * 切りそろえた前髪の 下のはしで、色ちがいの 毛束が 見えている はば（髪の座標）の いちばん 細い物。
 *   横の髪・つなぎの紙に ほとんど かくれた 毛束は、細い 切れはし・三日月の すじに 見える。十分な はばで 見えるか、置かないか
 */
const SEEN_LEAST = 2.7;
const leastSeen = (shapes) => {
  const papers = shapes.filter((s) => s.k === 'p');
  let [least, run] = [Infinity, 0];
  for (let x = 24; x <= 76; x += 0.1) {
    let hem = 60;
    while (hem > 30 && !papers.some((s) => windsIn(s.d, x, hem))) hem -= 0.2;
    const top = papers.findLast((s) => windsIn(s.d, x, hem - 0.6));
    if (top && top.f !== TONE_C) run += 0.1;
    else { if (run) least = Math.min(least, run); run = 0; }
  }
  return least;
};
test('F61｜前髪O2: 切りそろえた前髪の 毛束は、横の髪に ほとんど かくれて 細い 切れはしに ならない（切りそろえた前髪の全部 × うしろ髪なし・ボブ）', () => {
  const bad = tagged('front', 'cut').flatMap((kind) => [false, true].map((joined) => [`${FRONT_NAMES[kind]}${joined ? '×ボブ' : ''}`, leastSeen(frontFlow(kind, TONE_C, TONE_L, joined).free)])).filter(([, n]) => !(n >= SEEN_LEAST && n < 99));
  assert.deepEqual(bad, []);
  // 反例: 丸い横の髪の 下に、はしだけ のぞく 毛束を 敷く（直す前の 短いぱっつん）
  const [cast, ...rest] = frontFlow(4, TONE_C, TONE_L).free;
  assert.ok(leastSeen([cast, { k: 'p', d: 'M30 20 L40.6 20 L40.6 38.9 L30 38.9 Z', f: '#808080' }, ...rest.map((s) => (s.within && s.f !== TONE_C ? { ...s, f: TONE_C, d: 'M46 20 L55 20 L55 38.9 L46 38.9 Z' } : s))]) < SEEN_LEAST * 0.9);
});
