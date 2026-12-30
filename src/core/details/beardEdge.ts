/**
 * 役割: 輪郭のふち（もみあげ → あごの先）を長さでたどる道具と、ふちから外へ出す毛先のふち。
 * 入出力: edgeOf(shape) → Edge（at・sAt・sOf・turn）/ fringe(at, n, depth, from) → 毛先のふちの点の列（右半分）
 */
import { jawLine } from '../base.ts';
import { BURN_TOP } from './beardTable.ts';
import type { Dot } from './beardGeom.ts';

/** 輪郭のふち（右半分。もみあげの高さ → あごの先）を、長さでたどれるようにした物。輪郭ごとに1回だけ作る */
export interface Edge {
  /** s（0 = もみあげの上・1 = あごの先）の所から、inset だけ顔の内側（負は外側）の点 [中心からの横の距離, 高さ] */
  at: (s: number, inset?: number) => [number, number];
  /** 高さ y の所の s */
  sAt: (y: number) => number;
  /** 中心からの横の距離 dx の、下のふちの所の s */
  sOf: (dx: number) => number;
  /** ふちの向きが、水平から deg 度より寝る所の s（あごの下へ回りこむ所） */
  turn: (deg: number) => number;
}
const edges = new Map<number, Edge>();
export function edgeOf(shape: number): Edge {
  const kept = edges.get(shape);
  if (kept) return kept;
  const pts: [number, number][] = [[24.98, BURN_TOP], ...jawLine(shape).map(([x, y]): [number, number] => [x - 50, y])];
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const all = len[len.length - 1];
  const raw = (s: number): [number, number] => {
    const want = Math.min(1, Math.max(0, s)) * all;
    let i = 1;
    while (i < len.length - 1 && len[i] < want) i++;
    const f = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  };
  /** ふちの向き（単位ベクトル。あごの先へ向かう）。あごの先では水平（左右対称の折り返し） */
  const dir = (s: number): [number, number] => {
    if (s >= 0.999) return [-1, 0];
    const [a, b] = [raw(s - 0.02), raw(s + 0.02)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  const find = (ok: (s: number) => boolean) => {
    for (let s = 0; s <= 1; s += 0.005) if (ok(s)) return s;
    return 1;
  };
  const edge: Edge = {
    at: (s, inset = 0) => {
      const [x, y] = raw(s);
      const [dx, dy] = dir(s);
      return [Math.max(0, x - dy * inset), y + dx * inset];
    },
    sAt: (y) => find((s) => raw(s)[1] >= y),
    sOf: (dx) => find((s) => raw(s)[0] <= dx),
    turn: (deg) => find((s) => Math.atan2(dir(s)[1], -dir(s)[0]) <= (deg * Math.PI) / 180),
  };
  edges.set(shape, edge);
  return edge;
}
/**
 * 毛先のふち: 曲線 at(s)（s = 0 外 → 1 まん中。右半分）を、外へ depth(s) だけ出しながら、n 個の毛先とまん中の毛先1つにする（右半分の点の列）。
 *   毛先は、まん中の下へかたむける（毛の流れ）。谷は毛先の高さの VALLEY まで
 */
const VALLEY = 0.6;
/** あごのひげの毛先の谷（毛先が 2〜3 の小さなひげは、深くしないと1枚の紙に見える） */
export const CHIN_VALLEY = 0.5;
const REACHES = [0.86, 1.04, 0.8, 1, 0.9];
export function fringe(at: (s: number, inset: number) => readonly [number, number], n: number, depth: (s: number) => number, from = 0): Dot[] {
  const out: Dot[] = [];
  const step = (1 - from) / (n + 0.5);
  const put = (s: number, k: number, corner?: 1) => {
    const [x, y] = at(s, -depth(s) * k);
    out.push(corner ? [x, y, 1] : [x, y]);
  };
  for (let i = 0; i < n; i++) {
    const s = from + step * i;
    const tall = REACHES[i % REACHES.length];
    if (i) put(s, VALLEY, 1);
    else put(s, 0, 1);
    put(s + step * 0.42, tall * 0.82);
    put(s + step * 0.8, tall, 1);
  }
  put(1 - step * 0.5, VALLEY, 1);
  put(1 - step * 0.24, 0.86);
  put(1, 1.08, 1);
  return out;
}
