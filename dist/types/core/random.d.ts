/**
 * 役割: おまかせの顔（純粋な関数）。好みの分かれる物（ひげ・サングラス・帽子・しわ・はでな髪の色）は控えめに出す。
 *   目・眉・鼻・口の位置や大きさも、3人に1か所ほどずつ1目盛りだけ動かす（全員が標準の位置だと、パーツがちがっても同じ人に見える）
 *   出す顔は、組み合わせの決まり（pairs.ts の wornFace）を通した顔＝選んだ番号のまま絵になる（坊主にリボンのような、番号はあるのに描かれない組を出さない）
 * 入出力: randomFace(rand?) → Face / randomFaceId(rand?) → 符号
 *   randomFaces(count, { avoid?, rand? }) → Face[] … 並べても、同じ人・似た人がいるように見えない顔。背景だけがちがう同じ絵も出さない。avoid: もう並んでいる顔（符号か Face）
 *   rand: 0 以上 1 未満の乱数（既定 Math.random。テストで固定できる）
 */
import { type Face } from './code.ts';
type Rand = () => number;
/** A random face. Pass your own `rand` (0 ≤ n < 1) to get the same face every time. */
export declare function randomFace(rand?: Rand): Face;
export declare const randomFaceId: (rand?: Rand) => string;
export interface RandomFacesOptions {
    /** Faces that are already on screen. The new ones will not look like these either. */
    avoid?: readonly (Partial<Face> | string)[];
    /** Random numbers, 0 ≤ n < 1. Default `Math.random`. */
    rand?: Rand;
}
/** Random faces that do not look alike, for showing side by side. */
export declare function randomFaces(count: number, { avoid, rand }?: RandomFacesOptions): Face[];
export {};
