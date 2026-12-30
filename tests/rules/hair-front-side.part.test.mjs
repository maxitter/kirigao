// 役割: 前髪の横の先・帯・分け目・うず
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-side.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { oval as ovalOf, pathPoints } from '../../src/core/geom.ts';
import { frontFlow } from '../../src/core/hairFlow.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { RES, TONE_C, TONE_L, lightOf } from './lib/hairBase.mjs';
import { CUT_FRONTS, openEdges } from './lib/hairInner.mjs';

const FRINGE_SIDE = 23.4;
const FRINGE_FROM = 34;
const FLAP_MAX = 1.5;
/** 横の所に ふちが見えている紙のうち、いちばん手前（＝横の髪）を のぞいた 残りの ふちの長さ */
const flapOf = (art) => {
  // 影の無い紙（横の髪の ふちを おおう紙）は、ふちが 見えない
  const lens = openEdges(art, 'hairFrontFree').filter(({ shape }) => shape.lift !== 0).map(({ px }) => px.filter((q) => {
    const [x, y] = [Math.abs((q % (100 * RES)) / RES - 50), Math.floor(q / (100 * RES)) / RES];
    return x >= FRINGE_SIDE && y >= FRINGE_FROM;
  }).length / RES);
  return lens.slice(0, lens.findLastIndex((n) => n > 0)).reduce((a, b) => a + b, 0);
};
test('F25｜前髪J: 切りそろえた前髪の 帯は、両はしが 横の髪の 下に入る（顔より広い板・折れた角・二重の舌に しない）', () => {
  const bad = CUT_FRONTS.map((kind) => [kind, flapOf(faceArt({ ...BASE, front: kind, back: 0 }))]).filter(([, n]) => n > FLAP_MAX);
  assert.deepEqual(bad.map(([kind, n]) => `${FRONT_NAMES[kind]}（front ${kind}）: 帯の はしが ${n.toFixed(1)} 見える`), []);
});

test('F25｜検査が効いている 前髪J: 横の髪の上に のる 広い帯は 出る。横の髪を 上に重ねれば 出ない', () => {
  const art = faceArt({ ...BASE, front: 3, back: 0 });
  const band = { k: 'p', d: 'M23 18 H77 V45 H23 Z', f: '#444444' };
  const side = { k: 'p', d: 'M70 24 H81 V54 H72 Z M30 24 H19 V54 H28 Z', f: '#333333' };
  const put = (shapes) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes } : g)) });
  assert.ok(flapOf(put([side, band, { k: 'p', d: 'M49 18 H51 V20 H49 Z', f: '#333333' }])) > FLAP_MAX * 3);
  assert.equal(flapOf(put([band, side])), 0);
});

/** 前髪K: 生えぎわの すぐ上（枠の座標で 上へ 2）を こめかみから こめかみまで たどって、同じ明るさが 続いてよい割合の上限と、まん中の分け目を またぐ紙が 無いこと */
const HOOP_MAX = 0.5;
const ringRun = (kind, flow, base, headArt) => {
  const p = paint(headArt, RES);
  const N = p.size;
  const tone = new Float32Array(N * N).fill(-1);
  for (const [key, shapes] of [['hairFront', base], ['hairFrontFlow', flow.on], ['hairFrontFree', flow.free]]) {
    const g = headArt.groups.find((x) => x.key === key);
    if (!g) continue;
    const clip = g.mask ? raster([g.mask], g.t, RES) : null;
    for (const sh of shapes) {
      const m = raster([sh], g.t, RES);
      for (let q = 0; q < m.length; q++) if (m[q] && (!clip || clip[q])) tone[q] = lightOf(sh.f ?? sh.s);
    }
  }
  const row = [];
  for (let x = 30 * RES; x < 70 * RES; x++) {
    let y = 60 * RES;
    while (y > 0 && !p.keys[p.top[y * N + x]]?.startsWith('hair')) y--;
    row.push(tone[(y - 2 * RES) * N + x]);
  }
  let [most, run] = [0, 0];
  row.forEach((v, i) => { run = i && Math.abs(v - row[i - 1]) < 0.05 ? run + 1 : 1; most = Math.max(most, run); });
  return most / row.length;
};
/** 分け目（x = 50）を、高さ 22〜26（髪の座標）で またいでいる 毛束の紙の数 */
const acrossPart = (shapes) =>
  shapes.filter((sh) => sh.k === 'p' && pathPoints(sh.d).some((pts) => {
    const at = (x, y) => pts.reduce((odd, [ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length];
      return (ay > y) !== (by > y) && x < ax + ((bx - ax) * (y - ay)) / (by - ay) ? !odd : odd;
    }, false);
    return [22, 24, 26].some((y) => at(49, y) && at(51, y));
  })).length;
test('F20｜前髪K: おでこ出しは、まん中の分け目から 左右へ 流れる束に見える（生えぎわを囲む 同じ明るさの帯＝ヘアバンド に しない・分け目を またぐ紙が 無い）', () => {
  const run = ringRun(22, frontFlow(22, TONE_C, TONE_L), front(22, TONE_C, TONE_L), faceArt({ ...BASE, front: 22, back: 0 }));
  assert.ok(run <= HOOP_MAX, `同じ明るさが 生えぎわの ${run.toFixed(2)} 続く`);
  assert.equal(acrossPart(frontFlow(22, TONE_C, TONE_L).free), 0);
});

test('F20｜検査が効いている 前髪K: 生えぎわを 1周する 明るい帯・分け目を またぐ紙は 出る', () => {
  const band = { k: 'p', d: 'M20 50 C20 22 36 12 50 12 C64 12 80 22 80 50 L66 50 C66 34 58 28 50 28 C42 28 34 34 34 50 Z', f: TONE_L };
  const run = ringRun(22, { on: [], free: [band] }, front(22, TONE_C, TONE_L), faceArt({ ...BASE, front: 22, back: 0 }));
  assert.ok(run > HOOP_MAX * 1.5, `帯を 見のがす ${run}`);
  assert.equal(acrossPart([band]), 1);
});

/** 前髪L: 巻き毛の玉（だ円）の数だけ、うずの線がある（うずの まん中が、その玉の中にある）。無地の 丸を のこさない */
const plainCurls = (shapes) => {
  const curls = shapes.filter((sh) => sh.k === 'e' || sh.k === 'c');
  const swirls = shapes.filter((sh) => sh.k === 'p' && sh.s && !(sh.f && sh.f !== 'none')).flatMap((sh) => pathPoints(sh.d)).map((pts) => {
    const xs = pts.map(([x]) => x);
    const ys = pts.map(([, y]) => y);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  });
  return curls.filter((c) => !swirls.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < Math.min(c.rx ?? c.r, c.ry ?? c.r) * 0.6)).length;
};
test('F26｜前髪L: くるくるの 巻き毛は、どの玉にも うずがある（無地の 丸が 残らない）', () => {
  const shapes = front(18, TONE_C, TONE_L);
  assert.ok(shapes.filter((sh) => sh.k === 'e' || sh.k === 'c').length >= 12, '巻き毛の玉を 数えられていない');
  assert.equal(plainCurls(shapes), 0);
});

test('F26｜検査が効いている 前髪L: うずの無い玉は 出る', () => {
  const swirl = { k: 'p', d: 'M38 20 C38 17 42 17 42 20 C42 22 39 22 39 20', s: '#fff', w: 1 };
  assert.equal(plainCurls([ovalOf(40, 20, 6, 5, '#333'), ovalOf(60, 20, 6, 5, '#333'), swirl]), 1);
});
