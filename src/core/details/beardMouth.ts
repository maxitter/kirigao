/**
 * 役割: 口のふちの点の下ごしらえ（点の間をうめる・離れた線ごとに分ける・点を間引く）。ひげが口をよける穴を作るのに使う。
 * 入出力: filledReach(reach) → ふちの点の間をうめた Reach / partsOf(口の種類, clear) → 離れた線ごとの点の列 / thin(点の列) → 抜いてよい点を抜いた列 / HOLE_FINE・TALL（穴のふちを測る細かさ）
 */
import { lipsReach, type Reach } from '../fit.ts';
import type { Dot2 } from './beardGeom.ts';

/** 口をよける穴のふちを測る細かさ（片側の点の数）と、点を間引いてよいずれ（頭の座標） */
export const HOLE_FINE = 48;
const HOLE_SLACK = 0.05;
/** 高さがはばのこれより大きい線は、行ごとに左右のふちをとる */
export const TALL = 1.6;
/** 線（点の列）から、抜いても HOLE_SLACK しかずれない点を抜く（舌・口の角の段は残る） */
export const thin = (line: Dot2[]): Dot2[] => {
  if (line.length < 3) return line;
  const [[ax, ay], [bx, by]] = [line[0], line[line.length - 1]];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const off = line.map(([x, y]) => Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / len);
  const far = off.indexOf(Math.max(...off));
  return off[far] <= HOLE_SLACK ? [line[0], line[line.length - 1]] : [...thin(line.slice(0, far + 1)).slice(0, -1), ...thin(line.slice(far))];
};
/** 口のふちの点の間をうめる: となりの点（1.2 まで）との間が FILL_STEP より広ければ、途中の点を足す（点ごとに丸くよけるので、点の間が穴のあき HOLE_CLEAR より広いと、穴のふちが点線のようにぎざぎざになる・つながらない） */
const FILL_STEP = 0.12;
const filled = (pts: Reach['pts']): Reach['pts'] => {
  const out: [number, number, number][] = [];
  let start = 0;
  const join = (a: Reach['pts'][number], b: Reach['pts'][number]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (a[2] !== b[2] || len > 1.2) return false;
    const n = Math.ceil(len / FILL_STEP);
    for (let k = 1; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2]]);
    return true;
  };
  pts.forEach((at, i) => {
    out.push([...at]);
    if (pts[i + 1] && join(at, pts[i + 1])) return;
    join(at, pts[start]);
    start = i + 1;
  });
  return out;
};
/** ふちの点の間をうめた、口の届く範囲（口の種類ごとに1回だけ作る） */
const fills = new Map<Reach, Reach>();
export const filledReach = (reach: Reach): Reach => {
  let v = fills.get(reach);
  if (!v) fills.set(reach, (v = { ...reach, pts: filled(reach.pts) }));
  return v;
};
/** 口の線と線の間がこれよりせまければ、1つの穴にまとめる（口の座標） */
const PART_NEAR = 0.3;
/** 口のふちの点を、はなれた線ごとに分ける（口の座標）。clear = ふちの外に見せる肌（線と線の間がこれと PART_NEAR より広ければ分ける。2つの穴が重なった所は、塗りの決まり〔nonzero〕でひげになる）。ほかのかたまりの内側の物（歯・舌）は数えない。口の種類と大きさごとに1回だけ出す */
const parts = new Map<string, Reach['pts'][]>();
export function partsOf(kind: number, clear: number): Reach['pts'][] {
  const key = `${kind}|${clear}`;
  let v = parts.get(key);
  if (v) return v;
  const groups: Reach['pts'][] = [];
  let rest = [...filledReach(lipsReach(kind)).pts];
  while (rest.length) {
    const group = rest.splice(0, 1);
    for (let i = 0; i < group.length; i++) {
      const [x, y, p] = group[i];
      const near = ([a, b, q]: Reach['pts'][number]) => Math.hypot(a - x, b - y) < p + q + Math.max(clear, PART_NEAR) + 0.05;
      group.push(...rest.filter(near));
      rest = rest.filter((at) => !near(at));
    }
    groups.push(group);
  }
  const box = (g: Reach['pts']) => [0, 1].flatMap((n) => [-Math.min(...g.map((at) => at[n] - at[2])), Math.max(...g.map((at) => at[n] + at[2]))]);
  const boxes = groups.map(box);
  parts.set(key, (v = groups.filter((_, i) => !boxes.some((b, k) => k !== i && b.every((side, n) => side >= boxes[i][n])))));
  return v;
}
