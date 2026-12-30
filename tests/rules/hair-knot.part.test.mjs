// 役割: 束を巻くゴムの太さと、髪のいちばん上の空き
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-knot.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceTop as back7Top } from '../../src/core/extent.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { BACK_NAMES, back as back7Of } from '../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { backFace, every, isTie, paper } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';

const BACK7_RES = 16;
const BACK7_SPAN = 24;
const [BACK7_C, BACK7_D] = ['#674835', '#4a3022'];
/** 集めた髪・結んだ束の色 2 つ（地の色と、うしろに ある 髪の色＝おだんご2つの 玉の色）。奥の うなじ（濃い色）・玉に 巻いた毛（明るい色）は 数えない */
const BACK7_TONES = [BACK7_C, back7Of(16, BACK7_C, BACK7_D).behind[1].f];
const BACK7_TIED = tagged('back', 'tied');
/** 横へ 出てから すぐ 下へ 落ちる束（ツインテール・ハーフツイン・サイドポニー）: 束が ゴムの 下のはしの 横を 通るので、上のはし だけを 見る */
const BACK7_DROOP = tagged('back', 'droop');
/** ゴムの はしは、束の ふちより これだけ 外へ 出る（髪の座標） */
const BACK7_GRIP = 0.1;
/** ゴムの所の 束の太さは、前後 3 の 太さの これ以下 */
const BACK7_WAIST = 0.92;
/**
 * ゴム 1 本の きず: papers = 束の紙（玉を のぞく）。ゴムの まん中の線（弓なり）に 沿って、まん中から つながっている 髪の はしを 測る。
 *   ①束が ゴムの はしの外へ はみ出す（ゴムが 上に のせた 棒に 見える）②ゴムの所（前後 1 まで）が、前後 3 の所より 細くない。髪の無い側（玉の下）は 見ない
 */
const back7Wrap = (tie, papers, { droop = false } = {}) => {
  const pts = pathPoints(tie.d, 24).flat();
  const [a, b, mid] = [pts[0], pts.at(-1), pts[Math.floor(pts.length / 2)]];
  const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const bow = (mid[1] - cy) * ux - (mid[0] - cx) * uy;
  const box = { x: cx - BACK7_SPAN / 2, y: cy - BACK7_SPAN / 2, span: BACK7_SPAN };
  const size = BACK7_SPAN * BACK7_RES;
  const m = raster(papers, undefined, BACK7_RES, box);
  const at = (s, u) => {
    const v = s + bow * Math.max(0, 1 - (u / (len / 2)) ** 2);
    return m[Math.floor((cy + uy * u + ux * v - box.y) * BACK7_RES) * size + Math.floor((cx + ux * u - uy * v - box.x) * BACK7_RES)];
  };
  const run = (s) => {
    if (!at(s, 0)) return null;
    const far = (way) => { let u = 0; while (u < 9 && at(s, way * (u + 0.05))) u += 0.05; return u; };
    return [far(-1), far(1)];
  };
  const here = run(0);
  if (!here) return ['ゴムの下に 束が 無い'];
  const half = len / 2 + tie.w / 2;
  const out = [];
  const ends = droop ? [a[1] < b[1] ? here[0] : here[1]] : here;
  if (Math.max(...ends) > half - BACK7_GRIP) out.push(`束が ゴムの はしの外へ ${(Math.max(...ends) - half).toFixed(2)}`);
  if (droop) return out;
  const wide = (s) => { const r = run(s); return r ? [r[0] + r[1]] : []; };
  const beside = [...wide(-3), ...wide(3)];
  const share = Math.min(...wide(-1), ...wide(0), ...wide(1)) / Math.min(...beside);
  if (share > BACK7_WAIST) out.push(`ゴムの所が 細くない（前後の ${share.toFixed(2)}）`);
  return out;
};
const back7Faults = (kind) => {
  const { behind, tail, shoulder, over } = back7Of(kind, BACK7_C, BACK7_D);
  const all = [...behind, ...tail, ...shoulder, ...over];
  const papers = all.filter((s) => s.k === 'p' && BACK7_TONES.includes(s.f));
  const list = all.filter((s) => isTie(s));
  return [...(list.length ? [] : ['ゴムが 無い']), ...list.flatMap((t) => back7Wrap(t, papers, { droop: BACK7_DROOP.includes(kind) }))];
};
test('F138｜うしろ髪 51: ゴムは 束の はしから はしまでを 巻き、そこが いちばん 細い（付け根の髪が ゴムの はしの外へ はみ出さない。上に のせた 棒に 見えない。ゴムの ある うしろ髪の 全部・左右とも）', () => {
  const bad = BACK7_TIED.flatMap((k) => back7Faults(k).map((f) => `${BACK_NAMES[k]}: ${f}`));
  assert.deepEqual(bad, []);
  // 反例（直す前の 低めのおだんご・おだんご2つ・ひとつ結び の 付け根と ゴム）
  const strip = (d, w) => ({ k: 'p', d, s: '#888888', w });
  const low = back7Wrap(strip('M68.06 68.1 Q68.37 70.48 69.94 72.3', 2), [paper('M50 57 L61 56 C64 61.6 66.6 65.6 70.4 68 L68.4 72.4 C62 72.4 56 70 50 68 Z')]);
  assert.ok(low.some((f) => f.startsWith('束が ゴムの はしの外へ')), `反例: 上へ はみ出す 付け根 ${low}`);
  const side = back7Wrap(strip('M-3 0 Q0 1 3 0', 2), [paper('M-3.8 -4 L3.8 -4 L3.8 4 L-3.8 4 Z')]);
  assert.equal(side.length, 2, `反例: しぼられていない 束 ${side}`);
  assert.deepEqual(back7Wrap(strip('M-3 0 Q0 1 3 0', 2), [paper('M-4 -4 L4 -4 L1.8 0.6 L4 5 L-4 5 L-1.8 0.6 Z')]), [], 'まん中で しぼられた 束は 通る');
});

/** 顔の一覧・見本の絵の 上のはし（枠の座標。頭の上の 玉は、アイコンの枠 0 より 上に 出る） */
const BACK7_SHEET_TOP = -10;
/** 髪の いちばん上と、絵の 上のはしの 間に 要る 空き */
const BACK7_AIR = 1;
const back7Air = (face) => back7Top({ ...BASE, hat: 0, ...face }) - BACK7_SHEET_TOP;
test('F108｜うしろ髪 52: 髪の いちばん上と、絵の 上のはし（枠の座標 -10）の 間に 空きが 1 以上ある（頭の上の 玉が 切れて 見えない。うしろ髪の全部 × 輪郭の全部 × 前髪なし・ぱっつん・アップバング）', () => {
  const bad = [];
  for (const k of every('back')) for (const shape of every('shape')) for (const bangs of [0, 3, FRONT_NAMES.indexOf('アップバング')]) {
    const air = back7Air({ back: k, shape, front: bangs });
    if (air < BACK7_AIR) bad.push(`${BACK_NAMES[k]} × ${SHAPE_NAMES[shape]} × 前髪 ${bangs}: ${air.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
  // 反例: 直す前の おだんごの 玉（髪の座標 → 枠の座標は Y = 1.166y − 12.4）
  const t = backFace({ back: 15 }).groups.find((g) => g.key === 'hairBehind').t;
  const first = raster([{ k: 'e', x: 50, y: 7.8, rx: 7.5, ry: 5.6, f: BACK7_C }], t, BACK7_RES, { x: 38, y: -14, span: BACK7_SPAN }).indexOf(1);
  const old = -14 + Math.floor(first / (BACK7_SPAN * BACK7_RES)) / BACK7_RES - BACK7_SHEET_TOP;
  assert.ok(old < BACK7_AIR * 0.5, `反例: 上のはしに 付く 玉 ${old.toFixed(2)}`);
});
