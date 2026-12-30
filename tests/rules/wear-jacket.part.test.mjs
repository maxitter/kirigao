// 役割: 「形の決まり」の契約テスト。上着・学ラン・セーラー服の えりと ワッペン。服 1 種 × 標準の台で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-jacket.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { bodyDrop, HEAD_T, headPath, SHAPE_NAMES } from '../../src/core/base.ts';
import { CLOTH, CLOTH_NAMES, WHITE as SHIRT_WHITE } from '../../src/core/palette.ts';
import { wear, WEAR_NAMES } from '../../src/core/wear.ts';
import { colorGap, every, RES } from './lib/face-paint.mjs';
import { JACKETS } from './lib/face-tags.mjs';
import { CHEST, CHEST_SIZE, cutPaper, layered, STAND_OUT, strokeOf } from './lib/face-wear.mjs';

/** 上えりと下えりの 縫い目の先と、切れこみの角（えりの紙の外で、いちばん 前の開きに近い所）の すき間 */
const NOTCH_REACH = 0.2;

const notchGap = (lapels, gorge) => {
  const [res, view] = [16, { x: 52, y: 84, span: 12 }];
  const [cloth, seamAt] = [raster(lapels, undefined, res, view), raster([gorge], undefined, res, view)];
  const size = view.span * res;
  let corner = null;
  // 切れこみ（高さ 87 〜 89）の中で、えりの紙が無い いちばん左の所
  for (let y = 3 * res; y < 5 * res; y++) for (let x = 4 * res; x < size; x++) if (!cloth[y * size + x] && (!corner || x < corner[0])) corner = [x, y];
  let near = Infinity;
  seamAt.forEach((v, p) => { if (v) near = Math.min(near, Math.hypot((p % size) - corner[0], Math.floor(p / size) - corner[1])); });
  return near / res;
};

test('服⑭上着の 上えりと下えりの 縫い目は、切れこみの角まで 届く（手前で終わる 棒に見えない）［F333］', () => {
  for (const kind of JACKETS) {
    const [right, , gorge] = wear(kind, '#3b5b8c', 0).front.slice(-3);
    assert.ok(notchGap([right], gorge) < NOTCH_REACH, `${WEAR_NAMES[kind]}: ${notchGap([right], gorge)}`);
  }
});

test('検査が効いている 服⑭: 角の手前で終わる 縫い目は 出る［F333］', () => {
  const [right] = wear(9, '#3b5b8c', 0).front.slice(-3);
  assert.ok(notchGap([right], cutPaper('M61.6 87.75 L61.2 88.35 L55.9 83.9 L56.2 83.2 Z', '#223344')) > NOTCH_REACH * 1.2);
});

/** ワッペン（盾）の中で、盾と はっきり違う色の印の割合 */
const crestShare = ([shield, ...inner]) => {
  const view = { x: 64, y: 84, span: 14 };
  const area = raster([shield], undefined, 8, view);
  const mark = raster(inner.filter((sh) => colorGap(sh.f, shield.f) >= STAND_OUT), undefined, 8, view);
  return mark.reduce((n, v, p) => n + (v && area[p] ? 1 : 0), 0) / area.reduce((n, v) => n + v, 0);
};

test('服⑮ブレザーの ワッペンの中に、盾と 見分けられる 印がある・印は 盾から はみ出さない（服の色の全部）［F333］', () => {
  CLOTH.forEach((c, i) => {
    const crest = wear(9, c, 0).on;
    const share = crestShare(crest);
    assert.ok(share > 0.15 && share < 0.6, `${CLOTH_NAMES[i]}: 印の割合 ${share}`);
    const view = { x: 64, y: 84, span: 14 };
    const shield = raster([crest[0]], undefined, 8, view);
    assert.equal(raster(crest.slice(1), undefined, 8, view).reduce((n, v, p) => n + (v && !shield[p] ? 1 : 0), 0), 0);
  });
});

test('検査が効いている 服⑮: 無地の盾は 印が 0［F333］', () => {
  assert.equal(crestShare(wear(9, '#3b5b8c', 0).on.slice(0, 1)), 0);
});

/** 学ランの 白いカラーの、あごの紙の外に 見えている かたまり: [左のはし, 右のはし, 高さ] */
const linerPieces = (w, shape) => {
  const { top, list } = layered(w);
  const chin = raster([{ k: 'p', d: headPath(shape), f: '#fff' }], HEAD_T, RES, CHEST);
  const white = list.findIndex((sh) => sh === w.front[0] && sh.f === SHIRT_WHITE);
  const on = Array.from(top, (v, p) => white >= 0 && v === white && !chin[p]);
  const seen = new Uint8Array(on.length);
  const out = [];
  on.forEach((v, s) => {
    if (!v || seen[s]) return;
    const queue = [s];
    seen[s] = 1;
    let [x0, x1, y0, y1] = [Infinity, 0, Infinity, 0];
    while (queue.length) {
      const q = queue.pop();
      const [x, y] = [q % CHEST_SIZE, Math.floor(q / CHEST_SIZE)];
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      for (const r of [q - 1, q + 1, q - CHEST_SIZE, q + CHEST_SIZE]) if (on[r] && !seen[r]) { seen[r] = 1; queue.push(r); }
    }
    out.push({ from: CHEST.x + x0 / RES, to: CHEST.x + (x1 + 1) / RES, tall: (y1 + 1 - y0) / RES });
  });
  return out;
};

/** 切れはし: 首のはし（39.9 か 60.1）から 始まっていない・はばが 2 より せまい・太さが 0.6 より 細い */
const scraps = (pieces) => pieces.filter(({ from, to, tall }) => !(from < 40.4 || to > 59.6) || to - from < 2 || tall < 0.6);

test('服㉒学ランの 白いカラーは、首のはしから 続いて見えるか、まったく 見えない（あごの先や 両わきに 小さな 切れはしが 残らない。輪郭の全部）［F324］', () => {
  const seen = every('shape').map((shape) => {
    const pieces = linerPieces(wear(7, '#74533b', shape), shape);
    assert.deepEqual(scraps(pieces), [], SHAPE_NAMES[shape]);
    return pieces.length;
  });
  assert.ok(seen[0] === 1 && seen.filter(Boolean).length >= 5, `見える輪郭 ${seen}`);
});

test('検査が効いている 服㉒: 割れ目の角が 丸い えりは、たまご で あごの先に 白い三角が 残る［F324］', () => {
  const [shape, drop] = [1, bodyDrop(1)];
  const w = wear(7, '#74533b', shape);
  const y = 74.6 + drop;
  const half = `M50 ${y + 1.4} Q50.2 ${y} 51.8 ${y} H60.4 L61.2 ${80.8 + drop} Q56 ${82.4 + drop} 50 ${82.4 + drop} Z`;
  const left = `M50 ${y + 1.4} Q49.8 ${y} 48.2 ${y} H39.6 L38.8 ${80.8 + drop} Q44 ${82.4 + drop} 50 ${82.4 + drop} Z`;
  const old = { ...w, front: [w.front[0], cutPaper(`${half} ${left}`, '#84644e'), w.front[2], w.front[2]] };
  assert.ok(scraps(linerPieces(old, shape)).length >= 1);
});

/** セーラーの えりの 上のふち（肩の線）に、線の 切り口が 届いている長さと、えりの外へ 出た面積 */
const lineEnds = (flaps, lines) => {
  const [res, view] = [16, { x: 64, y: 76, span: 14 }];
  const size = view.span * res;
  const [cloth, drawn] = [raster(flaps, undefined, res, view), raster([lines], undefined, res, view)];
  let [touch, out] = [0, 0];
  for (let p = size * 2; p < cloth.length; p++) {
    if (!drawn[p]) continue;
    if (!cloth[p]) out++;
    else if (!cloth[p - size * 2]) touch++;
  }
  return [touch / 2 / res, out / res ** 2];
};

test('服㉓セーラー服の えりの 2本線は、肩の線まで届いて えりの形で切れる（丸い はしが 手前で終わらない・えりの外へ 出ない）［F326］', () => {
  const w = wear(8, '#3b5b8c', 0);
  const flaps = w.front.slice(1, 3);
  const [touch, out] = lineEnds(flaps, w.front[3]);
  assert.ok(touch > 1.3, `届いている長さ ${touch}`);
  assert.ok(out < 0.02, `外へ ${out}`);
});

test('検査が効いている 服㉓: 手前で終わる 丸い はしの線は 出る［F326］', () => {
  const flaps = wear(8, '#3b5b8c', 0).front.slice(1, 3);
  const [touch] = lineEnds(flaps, strokeOf('M73.9 82.2 C67.8 87.8 60.6 92 52.4 94.6 M71.6 81.55 C65.8 86.8 59.4 90.6 51.6 93.2', '#ffffff', 0.7));
  assert.ok(touch < 1, `${touch}`);
});
