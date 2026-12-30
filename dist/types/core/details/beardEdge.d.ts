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
export declare function edgeOf(shape: number): Edge;
/** あごのひげの毛先の谷（毛先が 2〜3 の小さなひげは、深くしないと1枚の紙に見える） */
export declare const CHIN_VALLEY = 0.5;
export declare function fringe(at: (s: number, inset: number) => readonly [number, number], n: number, depth: (s: number) => number, from?: number): Dot[];
