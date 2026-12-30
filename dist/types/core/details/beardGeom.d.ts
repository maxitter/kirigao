/**
 * 役割: ひげの形を作る道具（点・毛束の型、左右対称のパス、毛束のパス、毛束の重なりの直し、閉じた形の内外）。
 * 入出力: twin(右半分の点の列, cx) → 左右対称の閉じたパス / locks(毛束の列, cx) → 毛束の1つのパス / tuck(直す毛束, 手前の毛束) → 直した毛束 /
 *   smooth(t)・within(形, x, y) / 型 Dot・Dot2・Lock・Beard（beard() の戻り値）
 */
import { type Shape } from '../geom.ts';
/** ひげの点: [顔の中心からの横の距離, 高さ, 1 なら角] */
export type Dot = readonly [number, number] | readonly [number, number, 1];
/** 右半分の点の列（上の中心 → 右 → 下の中心）を、左右対称の閉じたパスにする。cx = 中心の x */
export declare const twin: (right: readonly Dot[], cx?: number) => string;
/** 毛束1本: 通り道の 3点（中心からの横の距離・高さ。根もと・まん中・先）と太さ */
export type Lock = readonly [spine: readonly [Dot2, Dot2, Dot2], w: number];
export type Dot2 = readonly [number, number];
/** 毛束の列を、左右に置いて1つのパスにする（図形を増やさない）。まん中の毛束（横の距離がどれも 0）は1本だけ */
export declare const locks: (list: readonly Lock[], cx?: number) => string;
/**
 * ほかの毛束の裏を通りぬけて、先だけ反対側に出る毛束を、裏か手前で終わらせる（先が小さなとげに見える）。
 *   list = 直す毛束 / over = 手前の毛束（同じ色どうしは、出ている先の短い方を直す）
 */
export declare const tuck: (list: readonly Lock[], over: readonly Lock[]) => Lock[];
/** 0〜1 に収めて、なめらかに 0 → 1 */
export declare const smooth: (t: number) => number;
/** 閉じた形（点の列）の内側か */
export declare const within: (poly: readonly (readonly [number, number])[], x: number, y: number) => boolean;
/** ひげの紙の組。jaw・out・lip・neck = 土台の紙 / flow・outFlow・lipFlow = 土台に重ねる毛束の紙 */
export interface Beard {
    jaw: Shape[];
    out: Shape[];
    lip: Shape[];
    neck: Shape[];
    flow: Shape[];
    outFlow: Shape[];
    lipFlow: Shape[];
}
