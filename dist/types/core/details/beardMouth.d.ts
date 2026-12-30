/**
 * 役割: 口のふちの点の下ごしらえ（点の間をうめる・離れた線ごとに分ける・点を間引く）。ひげが口をよける穴を作るのに使う。
 * 入出力: filledReach(reach) → ふちの点の間をうめた Reach / partsOf(口の種類, clear) → 離れた線ごとの点の列 / thin(点の列) → 抜いてよい点を抜いた列 / HOLE_FINE・TALL（穴のふちを測る細かさ）
 */
import { type Reach } from '../fit.ts';
import type { Dot2 } from './beardGeom.ts';
/** 口をよける穴のふちを測る細かさ（片側の点の数）と、点を間引いてよいずれ（頭の座標） */
export declare const HOLE_FINE = 48;
/** 高さがはばのこれより大きい線は、行ごとに左右のふちをとる */
export declare const TALL = 1.6;
/** 線（点の列）から、抜いても HOLE_SLACK しかずれない点を抜く（舌・口の角の段は残る） */
export declare const thin: (line: Dot2[]) => Dot2[];
export declare const filledReach: (reach: Reach) => Reach;
export declare function partsOf(kind: number, clear: number): Reach['pts'][];
