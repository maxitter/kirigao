/**
 * 役割: 髪・頭・かぶり物の紙の、外のふちを測る（純粋な計算）。
 * 入出力: Placed … [図形の並び, その座標 → 枠の座標の行列]
 *   lineOf(papers, xs, side) → 枠の x の並びでの、いちばん下（low）・上（top）のふちの高さ（枠の座標）
 *   edgeSpan(papers, y0, y1, m) → 高さ y0〜y1 の間の、いちばん外のふち [左, 右]（どれも行列 m の中の座標。紙が無ければ [50, 50]）
 */
import { type Shape } from '../geom.ts';
export type Mat = readonly number[];
export type Placed = readonly [readonly Shape[], Mat];
export declare const lineOf: (papers: readonly Placed[], xs: readonly number[], side: 'low' | 'top') => number[];
export declare function edgeSpan(papers: readonly Placed[], y0: number, y1: number, m: Mat): [number, number];
