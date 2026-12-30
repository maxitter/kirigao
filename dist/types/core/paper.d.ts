/**
 * 役割: 「紙の重なり」の描き方の決まり（純粋なデータ）。
 *   似顔絵は、色紙を切って重ねた絵として描く。紙の影は、同じ形を右下へずらして薄く重ねて作る（ぼかしの機能は使わない。どの環境でも同じに出る）。
 * 入出力:
 *   shadowLayers(lift, fine) → 重ねる影の層（下から順）。dx・dy＝ずらす量 / grow＝ふちを太らせる量 / o＝濃さ
 *     lift＝紙の浮き（0 は影なし・1 が薄い紙片・2 がふつうの紙）。fine=false は小さい表示用（1層だけ。SMALL_MIN_LIFT より薄い紙片は影なし）
 *   FINE_FROM（この一辺以上は fine で描く）。どの書き出し方でも、影の決まりはここだけに置く
 *   shadowShape(shape, layer) → その層の影として描く図形（形は同じ・色は SHADOW）。いちばん濃い層は、濃い帯が紙のふちからはなれるなら線を付けない
 *   SHADOW（影の色）
 *   liftOf(shape, groupLift) → その図形が落とす影の浮き（半透明の印は紙ではないので 0）
 *   shift(dx, dy, t) → 影をずらす transform（グループの写し方 t の手前に置く）/ cutter(shape) → 切り抜きに使う形（色は見えない）
 * 影の濃さは、図形の「塗り」と「線」に別々に付ける（fill-opacity・stroke-opacity）。図形やグループの opacity は使わない。
 *   opacity を図形ごとに掛けるか、塗りと線に別々に掛けるかは、描画の部品によってちがう。こう書くと、どれでも同じ重なり方になる
 */
import type { Shape } from './geom.ts';
export declare const SHADOW = "#2A1A10";
/** この大きさ（一辺）以上は、影を3層で描く */
export declare const FINE_FROM = 150;
/** 小さい表示では、これより薄い紙片の影を省く */
export declare const SMALL_MIN_LIFT = 0.7;
export interface ShadowLayer {
    dx: number;
    dy: number;
    grow: number;
    o: number;
}
export declare function shadowLayers(lift: number, fine: boolean): ShadowLayer[];
/**
 * 紙 s の影の1層ぶんの形。
 *   影は、塗りと線に別々に濃さが付く（ファイルの冒頭の決まり）。影の線の内側の半分は塗りと重なって二重に濃い帯になる。
 *   いちばん濃い層（太らせ 0）で、その帯が紙のふちの外に出る（ずれ > 紙の線の太さ）と、ふちからはなれた濃い細い線に見える。そのときは線を付けず、塗りだけの影にする
 */
export declare function shadowShape(s: Shape, l: ShadowLayer): Shape;
/** その図形が落とす影の浮き（半透明の印は紙ではないので落とさない） */
export declare const liftOf: (s: Shape, groupLift?: number) => number;
/** 影をずらす量（グループの写し方の手前に置く） */
export declare const shift: (dx: number, dy: number, t?: string) => string;
/** 切り抜きに使う形（色は見えない） */
export declare const cutter: (s: Shape) => Shape;
