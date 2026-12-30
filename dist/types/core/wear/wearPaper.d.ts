/**
 * 役割: 服の紙を作る小さな道具（丸のボタン・点の列を直線で切る・左右のえりと影を落とす紙）。
 * 入出力: up(図形, 持ち上げ)・pair(右半分のパス) → 左右のパス / pips・buttons → ボタンのパス / keep・loopPath → 点の列を切る / heldBack・caster・both・bandCaster → えりの紙（影つき）
 */
import { type Shape } from '../geom.ts';
export declare const up: (s: Shape, lift: number) => Shape;
/** 右半分の形を、左右の2つの輪として1つのパスにする */
export declare const pair: (d: string) => string;
/** 丸をいくつも並べたパス（ボタン） */
export declare const pips: (spots: readonly (readonly [number, number])[], r: number) => string;
/**
 * 前のボタンの高さ（枠の座標・まるの輪郭で）: いちばん上（枠の中に見える1つ）と間かく。紙の下のはしまで等間隔に続く。
 *   枠の中の1つは、体をいちばん下げる輪郭（おもなが 4.5）でも全部が枠の中に入り、枠のはしから 1 以上あく。次の1つは、下げない輪郭でも枠の外から始まる
 *   （どの輪郭でも、アイコンの下のはしで半分に切れたボタンが出ない。半径 1.3 まで）
 */
export declare const BUTTON_Y = 93.2;
export declare const BUTTON_STEP = 8.4;
export declare const COLUMN: number[];
export declare const buttons: (r: number, x?: number, ys?: readonly number[]) => string;
export type P = readonly [number, number];
/** 点の列（1つの輪）を、直線（通る点 o・向きに直角な a・そこからの距離 at）の片側（sign）だけ残して切る */
export declare const keep: (pts: readonly P[], [ox, oy]: P, [ax, ay]: P, at: number, sign: number) => P[];
export declare const loopPath: (pts: readonly P[]) => string;
/**
 * 影を落とす紙（左右を1枚のパスに）。この上に、影なしのえりを重ねる
 *   紙の影は右下へ落ちるので、そのまま影を付けると、左のえりだけ首の肌に影が落ち、上のはしにかぎ形の点ができる（右には出ない）。首の側を引っこめた形（heldBack）に影を落とさせる。
 *   首の側の影は、左右同じ形の内側の紙（rim・FLAP_IN など）だけが見せる
 */
export declare const caster: (right: string, left: string, c: string, lift: number, w?: number) => Shape;
/** 左右のえり（2枚）。d = 右のえり。1枚目 ＝ 右のえり（見える紙）と引っこめた左・2枚目 ＝ 左のえり（影なし。1枚目の左にぴったりのる） */
export declare const both: (d: string, c: string, lift: number) => Shape[];
/** 首を囲む1枚の紙（カーディガンの前立て）の影を落とす紙。d = 右半分。w = 見える紙の線の太さ */
export declare const bandCaster: (d: string, c: string, lift: number, w: number) => Shape;
