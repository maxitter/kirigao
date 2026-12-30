/**
 * 役割: 髪・頭・かぶり物の紙の、外のふちを測る（純粋な計算）。
 * 入出力: Placed … [図形の並び, その座標 → 枠の座標の行列]
 *   lineOf(papers, xs, side) → 枠の x の並びでの、いちばん下（low）・上（top）のふちの高さ（枠の座標）
 *   edgeSpan(papers, y0, y1, m) → 高さ y0〜y1 の間の、いちばん外のふち [左, 右]（どれも行列 m の中の座標。紙が無ければ [50, 50]）
 */
import { pathPoints, type Shape } from '../geom.ts';
import { edgeLine } from './wornLine.ts';

export type Mat = readonly number[];
export type Placed = readonly [readonly Shape[], Mat];

export const lineOf = (papers: readonly Placed[], xs: readonly number[], side: 'low' | 'top'): number[] => {
  const lines = papers.map(([shapes, m]) => edgeLine(shapes, xs.map((x) => (x - m[4]) / m[0]), side).map((y) => y * m[3] + m[5]));
  return xs.map((_, i) => (side === 'low' ? Math.max : Math.min)(...lines.map((l) => l[i])));
};

/** 円・だ円のふちの点 */
const ring = (s: Exclude<Shape, { k: 'p' }>): [number, number][] => {
  const [rx, ry, turn] = s.k === 'c' ? [s.r, s.r, 0] : [s.rx, s.ry, ((s.rot ?? 0) * Math.PI) / 180];
  return Array.from({ length: 48 }, (_, i) => {
    const [x, y] = [rx * Math.cos((i * Math.PI) / 24), ry * Math.sin((i * Math.PI) / 24)];
    return [s.x + x * Math.cos(turn) - y * Math.sin(turn), s.y + x * Math.sin(turn) + y * Math.cos(turn)];
  });
};

export function edgeSpan(papers: readonly Placed[], y0: number, y1: number, m: Mat): [number, number] {
  let [l, r] = [50, 50];
  for (const [shapes, own] of papers) {
    // 紙の座標 → m の座標（同じ座標なら、そのまま）
    const [sx, sy] = [own[0] / m[0], own[3] / m[3]];
    const [dx, dy] = [(own[4] - m[4]) / m[0], (own[5] - m[5]) / m[3]];
    for (const s of shapes) {
      const pad = s.s ? ((s.w ?? 1) / 2) * sx : 0;
      const loops = s.k === 'p' ? pathPoints(s.d, 24) : [ring(s)];
      for (const loop of loops) loop.forEach((a, i) => {
        const b = loop[(i + 1) % loop.length];
        const [ax, ay, bx, by] = [a[0] * sx + dx, a[1] * sy + dy, b[0] * sx + dx, b[1] * sy + dy];
        // 辺のうち、高さ y0〜y1 にある所の両はし
        const at = (y: number) => (ay === by ? ax : ax + ((Math.min(Math.max(y, Math.min(ay, by)), Math.max(ay, by)) - ay) * (bx - ax)) / (by - ay));
        if (Math.max(ay, by) < y0 || Math.min(ay, by) > y1) return;
        for (const x of [at(y0), at(y1)]) [l, r] = [Math.min(l, x - pad), Math.max(r, x + pad)];
      });
    }
  }
  return [l, r];
}
