/**
 * 役割: 紙の重なりの「上のふちの線」「下のふちの線」を、形（パス）から測る（純粋な計算）。
 * 入出力: edgeLine(shapes, xs, side) → x の並びと同じ数の高さ（図形と同じ座標。ふちの線の太さをふくむ）
 *     side: 'low' = いちばん下のふち / 'top' = いちばん上のふち。その x に紙が無ければ、low は -Infinity・top は Infinity
 *   turnsOf(line, least) → 線が上下に折り返す回数（least より小さいゆれは数えない）。つながった面の前髪は 1 まで、毛先に分かれた前髪は多い
 */
import { type Shape } from '../geom.ts';
export declare function edgeLine(shapes: readonly Shape[], xs: readonly number[], side: 'low' | 'top'): number[];
export declare function turnsOf(line: readonly number[], least: number): number;
