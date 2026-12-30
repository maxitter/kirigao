import type { Face } from './code.ts';
/**
 * パスのいちばん上（ax・x + ay・y がいちばん小さい所の値）。曲線は、頂点（傾きが 0 になる所）を式で求める。点に分けて測ると、頂点が点の間に落ちて、実際より下に見積もる
 *   円弧だけは点に分けて測り、点の間でふくらむ分（半径 ×（1 − cos(1目盛りの半分)））を引く（実際より下にはならない）
 */
export declare function pathTop(d: string, ax: number, ay: number): number;
export declare function faceTop(face: Face): number;
export declare const BARE_TOP: number;
