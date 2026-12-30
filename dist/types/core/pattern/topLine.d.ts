/**
 * 役割: 型紙の約束 2 の寸法。髪の「上のふちの線」（横の位置ごとの、いちばん上の高さ）を、形から測る（純粋な関数）。
 * 入出力: topLine(shapes) → TopLine … 図形の列のいちばん上のふち。頭の丸み（TOP。うしろ髪の面が必ず持つ）より下にはしない。線の太さの半分をふくむ。塗りの無い線（うず）は数えない
 *   heightAt(line, x) → その x での高さ（髪の座標。小さいほど上。測る範囲の外はいちばん近いはし）
 *   hiddenShare(line, ball) → だ円の玉のうち、線より下（＝ 前髪のうしろ）に入る面積の割合（0〜1）
 *   pocket(line, ball) → 玉の下と線の間に、囲まれて残るすきまの面積
 *   CROWN … 頭の丸みだけの線（ふつうの前髪は、みなこの線）
 *   測るのは1回だけ: 呼ぶ側（hairBack/buns.ts）が、前髪ごとに控える
 */
import { type Shape } from '../geom.ts';
/** 横の位置ごとの高さ（FROM から STEP ごと） */
export type TopLine = Float64Array;
export declare const CROWN: TopLine;
export declare function topLine(shapes: readonly Shape[]): TopLine;
export declare const heightAt: (line: TopLine, x: number) => number;
/** 玉（だ円）。まん中と半径 */
export interface Round {
    x: number;
    y: number;
    rx: number;
    ry: number;
}
/** 玉の下と線の間に、囲まれて残るすきま（玉の下に背景がのぞく小さな穴）のうち、いちばん大きい物の面積（髪の座標）。玉の外へ開いているすきまは数えない */
export declare function pocket(line: TopLine, { x, y, rx, ry }: Round): number;
export declare function hiddenShare(line: TopLine, { x, y, rx, ry }: Round): number;
