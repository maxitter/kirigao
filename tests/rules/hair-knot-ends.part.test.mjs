// 役割: ゴムのはしの出方・おだんごにゴムをのせない
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-knot-ends.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, back as BACK8_of } from '../../src/core/hairBack.ts';
import { isTie, paper } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';

const BACK8_RES = 16;
const BACK8_SPAN = 24;
const [BACK8_C, BACK8_D] = ['#674835', '#4a3022'];
/** 結んだ髪の色 2 つ（束の 地の色と、うしろに ある 髪の色）。奥の うなじ（濃い色）は 数えない: ゴムの はしが その上に 浮いて 見える */
const BACK8_TONES = [BACK8_C, BACK8_of(16, BACK8_C, BACK8_D).behind[1].f];
const BACK8_TIED = tagged('back', 'tied');
/** 左右の 差を 見ない物: 横へ 出てから 落ちる束（ツインテール・ハーフツイン・サイドポニー。下のはしは 束の 上に のる） */
const BACK8_ONE_SIDED = tagged('back', 'droop');
/** 玉の おだんごの 全部（ゴムを 見せない＝うしろ髪 1） */
const BACK8_BUNS = tagged('back', 'ball');
/** ゴムの はしが 束の外へ 出る 長さ（髪の座標。一覧の絵では 1 が 約 4px）と、左右の 差 */
const BACK8_JUT = 1;
const BACK8_JUT_DIFF = 0.4;
/** ゴムの 線の上で、ゴムの はしの 外に 残る 玉の髪（指摘された 34 は 4.1・指摘の無い 低めのおだんご は 2.7） */
const BACK8_SPILL = 3.2;
const BACK8_frame = (tie) => {
  const pts = pathPoints(tie.d, 24).flat();
  const [a, b, mid] = [pts[0], pts.at(-1), pts[Math.floor(pts.length / 2)]];
  const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  return { cx, cy, len, ux, uy, bow: (mid[1] - cy) * ux - (mid[0] - cx) * uy, box: { x: cx - BACK8_SPAN / 2, y: cy - BACK8_SPAN / 2, span: BACK8_SPAN } };
};
/** ゴムの 左・右の 半分が、結んだ髪の外へ 出る 長さ: 髪に のっていない ゴムの 画素の 面積 ÷ ゴムの 太さ（太さの中で ならした 長さ） */
const BACK8_juts = (tie, papers) => {
  const { cx, cy, ux, uy, box } = BACK8_frame(tie);
  const size = BACK8_SPAN * BACK8_RES;
  const [hair, band] = [raster(papers, undefined, BACK8_RES, box), raster([tie], undefined, BACK8_RES, box)];
  const area = [0, 0];
  band.forEach((on, q) => {
    if (!on || hair[q]) return;
    const [x, y] = [((q % size) + 0.5) / BACK8_RES + box.x - cx, (Math.floor(q / size) + 0.5) / BACK8_RES + box.y - cy];
    area[x * ux + y * uy < 0 ? 0 : 1] += 1 / BACK8_RES ** 2;
  });
  return area.map((v) => v / tie.w);
};
/** ゴムの まん中の線（弓なり）の 上で、ゴムの 左右の はしの 外に つながって 残る 髪の 長さ（長い ほう） */
const BACK8_spill = (tie, papers) => {
  const { cx, cy, len, ux, uy, bow, box } = BACK8_frame(tie);
  const size = BACK8_SPAN * BACK8_RES;
  const hair = raster(papers, undefined, BACK8_RES, box);
  const at = (u) => {
    const v = bow * Math.max(0, 1 - (u / (len / 2)) ** 2);
    return hair[Math.floor((cy + uy * u + ux * v - box.y) * BACK8_RES) * size + Math.floor((cx + ux * u - uy * v - box.x) * BACK8_RES)];
  };
  const far = (way) => { let u = 0; while (u < 11 && at(way * (u + 0.05))) u += 0.05; return u; };
  return Math.max(far(-1), far(1)) - (len + tie.w) / 2;
};
const BACK8_parts = (kind) => {
  const { behind, tail, shoulder, over } = BACK8_of(kind, BACK8_C, BACK8_D);
  const all = [...behind, ...tail, ...shoulder, ...over];
  return { ties: all.filter((s) => isTie(s)), papers: all.filter((s) => BACK8_TONES.includes(s.f)) };
};
const BACK8_jutFaults = (tie, papers, oneSided) => {
  const [a, b] = BACK8_juts(tie, papers);
  return [
    ...(Math.max(a, b) > BACK8_JUT ? [`ゴムの はしが 束の外へ ${Math.max(a, b).toFixed(2)}`] : []),
    ...(!oneSided && Math.abs(a - b) > BACK8_JUT_DIFF ? [`左右の 差 ${Math.abs(a - b).toFixed(2)}`] : []),
  ];
};
const BACK8_band = (d, w) => ({ k: 'p', d, s: '#888888', w });
test('F139｜うしろ髪 53: ゴムの はしは、束の ふちから 少ししか 出ない・左右で 同じくらい 出る（片方だけ 長く 出て、うしろの髪の上に 浮いて 見えない。ゴムの ある うしろ髪の 全部・左右とも）', () => {
  const bad = BACK8_TIED.flatMap((k) => {
    const { ties, papers } = BACK8_parts(k);
    assert.ok(ties.length > 0, `${BACK_NAMES[k]}: ゴムが 無い`);
    return ties.flatMap((t) => BACK8_jutFaults(t, papers, BACK8_ONE_SIDED.includes(k)).map((f) => `${BACK_NAMES[k]}: ${f}`));
  });
  assert.deepEqual(bad, []);
});

test('F139｜検査が効いている うしろ髪 53: 左の はしだけ 長く 出る ゴム（直す前の ひとつ結び）は 出る', () => {
  const bundle = [
    paper('M62.03 62.42 C62.64 66.61 62.96 71.39 63.02 76.75 C63.34 78.38 66.25 78.88 66.98 77.25 C67.72 75.62 69.36 66.39 67.97 61.58 Z'),
    paper('M63.54 77.65 C64.18 80.41 64.75 86.64 64.98 88.88 L74.22 86.32 C73.12 83.76 70.87 81.79 69.75 80.41 C68.64 79.03 66.99 77.37 66.46 76.35 Z'),
  ];
  assert.equal(BACK8_jutFaults(BACK8_band('M62.28 76.72 Q64.8 78.22 67.72 78.08', 2.4), bundle, false).length, 2);
  assert.deepEqual(BACK8_jutFaults(BACK8_band('M-2.4 0 Q0 0.8 2.4 0', 2.4), [paper('M-4 -5 L4 -5 L2.2 0.4 L4 6 L-4 6 L-2.2 0.4 Z')], false), [], 'まん中で しぼられた 束の 両はしに そろう ゴムは 通る');
});

test('F100｜うしろ髪 54: おだんごの 玉には ゴムが のらない（どの おだんごも ゴム 0。1 本でも あれば、ゴムの はしの 外に 残る 玉の 長さで「玉に はった 札・口」を 見る）', () => {
  for (const k of BACK8_BUNS) {
    const { ties, papers } = BACK8_parts(k);
    assert.equal(ties.length, 0, `${BACK_NAMES[k]}: 玉に ゴム（はしの 外に 玉が ${ties.map((t) => BACK8_spill(t, papers).toFixed(2)).join('・')}）`);
  }
  // 反例: 下が 平らな 玉の 中に のった ゴム（直す前の ゆるおだんご）
  const flat = paper('M46.47 13.34 C43.74 12.75 41.72 10.36 41.67 9.44 C41.98 7.43 44.5 4.91 45.69 4.4 C48.43 3.58 52.71 3.75 53.92 4.21 C56.33 5.46 58.3 8.3 58.33 9.25 C58.36 11.32 55.1 13.15 53.92 13.34 Z');
  const old = BACK8_spill(BACK8_band('M47.3 12.15 Q50 12.96 52.7 12.15', 2.1), [flat]);
  assert.ok(old > BACK8_SPILL * 1.1, `反例: 玉の 中の ゴム ${old.toFixed(2)}`);
});
