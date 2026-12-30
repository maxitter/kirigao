// 役割: 「形の決まり」の契約テスト。オーバーオール・ジャージ・ユニフォームの形。服 1 種 × 標準の台（輪郭の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-sport.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES, shoulders } from '../../src/core/base.ts';
import { pathPoints, sym } from '../../src/core/geom.ts';
import { wear } from '../../src/core/wear.ts';
import { every, RES, SIZE } from './lib/face-paint.mjs';
import { CHEST, CHEST_SIZE, cutPaper, layered, strokeOf } from './lib/face-wear.mjs';

/** オーバーオールの布が、腕（胴の はばの外。まん中から 32.5 より外）を おおう面積の割合 */
const armCover = (sh) => {
  const mask = raster([sh], undefined, RES, { x: 0, y: 100, span: 100 });
  let [n, on] = [0, 0];
  for (let y = 4 * RES; y < 28 * RES; y++) for (let x = 0; x < SIZE; x++) if (Math.abs((x + 0.5) / RES - 50) > 32.5) { n++; on += mask[y * SIZE + x]; }
  return on / n;
};

test('服⑤オーバーオールの布は 胴だけを おおう（腕は 中の T シャツの袖）・肩ひもの 上のはしと 肩の線の間に 中のシャツが のぞかない（輪郭の全部）［F328］', () => {
  for (const shape of every('shape')) {
    const w = wear(13, '#3b5b8c', shape);
    const bib = w.front.find((sh) => sh.f === '#3b5b8c');
    assert.ok(armCover(bib) < 0.01, `${SHAPE_NAMES[shape]}: 腕を ${armCover(bib)} おおう`);
    // ひもの まん中（x = 69.5）: 上から見て はじめに出る紙が ひも
    const { at, list } = layered(w);
    for (const x of [30.6, 69.4]) {
      let y = CHEST.y;
      while (at(x, y) < 0) y += 1 / RES;
      const strap = list.findIndex((sh) => /^M67 /.test(sh.d ?? ''));
      const first = [0, 1].some((k) => at(x, y + k / RES) === strap);
      assert.ok(first, `${SHAPE_NAMES[shape]}: 肩の線（${y}）と ひもの間に すき間`);
    }
  }
});

test('検査が効いている 服⑤: 枠のはしまで広がる布は、腕を おおう［F328］', () => {
  assert.ok(armCover(cutPaper('M32 90 H68 C68 100 73 109 101 113 V130 H-1 V113 C27 109 32 100 32 90 Z', '#3b5b8c')) > 0.5);
});

/** 2本の線（右）の 間かくの [最小, 最大]（下の線の点から、上の線への いちばん近い距離。えりの下 x 60 から、紙のはしまで） */
const lineGap = ([a, b]) => {
  const dist = ([x, y]) => Math.min(...a.slice(1).map(([x2, y2], i) => {
    const [x1, y1] = a[i];
    const len = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    const t = len ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / len)) : 0;
    return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1));
  }));
  const all = b.filter(([x, y]) => x > 60 && y < 125).map(dist);
  return [Math.min(...all), Math.max(...all)];
};

test('服⑧ジャージの 肩の 2本線は、えりから 腕まで 同じ間かく（寄って くっつかない）・始まりは えりの下に かくれる。えりに 途中で切れた 横線が無い（輪郭の全部）［F327］', () => {
  for (const shape of every('shape')) {
    const w = wear(10, '#3b5b8c', shape);
    const pair = pathPoints(w.on[0].d, 24).slice(0, 2);
    const [lo, hi] = lineGap(pair);
    assert.ok(hi - lo < 0.4 && lo > 1.8, `${SHAPE_NAMES[shape]}: 間かく ${lo} 〜 ${hi}`);
    const collar = raster([w.front[0]], undefined, RES);
    for (const loop of pair) { const [x, y] = loop[0]; assert.ok(collar[Math.round(y * RES) * SIZE + Math.round(x * RES)], `${SHAPE_NAMES[shape]}: 線の始まり ${x},${y} が えりの外`); }
    assert.ok(!/H/.test(w.front[1].d), 'えりに 横線がある');
  }
});

test('検査が効いている 服⑧: えりの下で 1点に寄る 2本線は 出る［F327］', () => {
  const [lo, hi] = lineGap(pathPoints('M58 81.3 C68 81.9 80 85.6 90.2 90.9 C95.4 93.7 98.2 97.4 98.2 103 V130 M56.4 80.6 C59 84.4 73 84.8 88.8 93.2 C93.4 95.6 95.4 98.8 95.4 104 V130', 24));
  assert.ok(hi - lo > 0.8, `${lo} 〜 ${hi}`);
});

/** 肩の線の上のはし（右。えりの外のふち 60.8 〜 袖 70）で、白い胴が のぞいている はば */
const whiteOnShoulder = (w) => {
  const { top, color } = layered(w);
  let n = 0;
  for (let x = 60.8; x < 70; x += 1 / RES) {
    let y = 0;
    while (top[y * CHEST_SIZE + Math.floor((x - CHEST.x) * RES)] < 0) y++;
    // ふちの 1画素 下（ふちの にじみを さける）
    if (color(top[(y + 1) * CHEST_SIZE + Math.floor((x - CHEST.x) * RES)]) !== w.body) n++;
  }
  return n / RES;
};

test('服⑱ユニフォームの 袖の色は、肩の上で えりのふちに じかに つながる（間に 白い胴が 細く のぞかない。輪郭の全部）［F325］', () => {
  for (const shape of every('shape')) assert.equal(whiteOnShoulder(wear(14, '#3b5b8c', shape)), 0, SHAPE_NAMES[shape]);
});

test('検査が効いている 服⑱: 胴の白が 肩の線まで 上がる形は 出る［F325］', () => {
  const w = wear(14, '#3b5b8c', 0);
  const old = cutPaper(sym('M50 87.3 C56.6 87.3 61.8 84.2 62.7 78.6 L63.2 78.6 C67.4 84.8 73.8 91.6 79 99 C80.6 101.4 81 104 81 108 V130 H50'), w.on[0].f);
  assert.ok(whiteOnShoulder({ ...w, on: [old, w.on[1]] }) >= 0.5);
});

/** ジャージの 肩の線（右の 2本）を 肩の紙の形で切って塗り、枠の中（高さ 80 〜 下のはし bottom）で いちばん外の x と、行ごとの 線の本数の いちばん少ない数 */
const armLines = (w, sh, bottom) => {
  const [res, view] = [8, { x: 0, y: 20, span: 110 }];
  const size = view.span * res;
  const [cloth, drawn] = [raster([{ k: 'p', d: shoulders(w.neckline, w.drop), f: w.body }], undefined, res, view), raster([sh], undefined, res, view)];
  let [out, least] = [0, 9];
  for (let y = 0; y < (bottom - view.y) * res; y++) {
    let [runs, on] = [0, false];
    for (let x = 60 * res; x < size; x++) {
      const v = cloth[y * size + x] && drawn[y * size + x];
      if (v) out = Math.max(out, (x + 1) / res);
      // 枠（0 〜 100）の中に 見える線だけ 数える
      if (v && !on && x < 100 * res) runs++;
      on = v;
    }
    if (y / res + view.y > 95 + w.drop) least = Math.min(least, runs);
  }
  return { out, least };
};

/** 枠のはし（x 100）と 線の間に、いつも あける 服の地の幅 */
const FRAME_GAP = 3;

test('服㉖ジャージの 肩の 2本線は、2本とも 枠の中に見えたまま 袖を 下りる: 枠のはしに 沿わない（絵の枠線に見えない）・途中で 1本に ならない（アイコンの 下 100・顔づくり画面の 下 116。輪郭の全部）［F327］', () => {
  for (const shape of every('shape')) for (const bottom of [100, 116]) {
    const w = wear(10, '#3b5b8c', shape);
    const { out, least } = armLines(w, w.on[0], bottom);
    assert.ok(out <= 100 - FRAME_GAP, `${SHAPE_NAMES[shape]}・下 ${bottom}: いちばん外 ${out}`);
    assert.ok(least === 9 || least === 2, `${SHAPE_NAMES[shape]}・下 ${bottom}: ${least} 本`);
  }
});

test('検査が効いている 服㉖: 肩の線と 同じ間かくのまま 腕へ 下ろした線（直す前の形）は 出る［F327］', () => {
  const old = strokeOf('M56.64 80.5 L60.64 80.89 C67.6 81.57 80.56 85.1 90.72 90.31 C95.95 92.97 99.3 96.88 99.3 102.2 V130 M56.42 82.69 L60.42 83.08 C67.17 83.74 79.88 87.21 89.72 92.27 C94.09 94.49 97.1 97.76 97.1 102.2 V130', '#ffffff', 1.1);
  const { out } = armLines(wear(10, '#3b5b8c', 0), old, 100);
  assert.ok(out > 99, `${out}`);
});
