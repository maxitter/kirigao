import { type Sheet } from './sheet.ts';
/**
 * まっすぐ下ろす前髪: てっぺんから、前髪の線 ys(x) まで下ろす帯。左右対称。外側から重ねて、まん中を最後に。
 *   毛先の切り口は、前髪の線のかたむきに合わせる（弧の前髪で、階段に見せない）。steps = 帯ごとの長さの差
 */
export declare function bangs(ys: (x: number) => number, { half, n, w, tip, tones, steps }?: {
    half?: number | undefined;
    n?: number | undefined;
    steps?: readonly number[] | undefined;
    tip?: number | undefined;
    tones?: readonly (0 | 1 | 2)[] | undefined;
    w?: number | undefined;
}): Sheet[];
/** 毛束を置く、見えるはば（前髪の線の上。髪の座標）の下限。これより細くしか見えない毛束は置かない（横の髪のきわに、色ちがいの細い切れはしが残る） */
export declare const LOCK_SEEN = 3;
/**
 * 切りそろえた前髪: てっぺんから前髪の線 ys(x) まで下ろす毛束。境の線をとなりへふくらませて重ね、下のはしはどの毛束も ys の線そのもの（1本の線。段・切りそこねを作らない）。
 *   おでこへ影を落とすのは、いちばん下に敷く1枚（全部の毛束を合わせた1本の輪郭 cast）だけ。毛束の影は cast の中だけに描く
 *   half = 毛束の外のはし（まん中から）/ seen = 上にのる横の髪の内のふち [左, 右]（まん中からの距離。無しは half まで全部見える。もみあげ sides() は帯のはしにかかるだけで毛束を切らないので、half のままでよい）
 *   横の髪のきわの毛束は、横の髪の内のふちで終わらせる（先を横の髪に切らせない）。見えるはばが LOCK_SEEN に足りない物は置かず、となりの毛束を横の髪のふちまで広げる。
 *   左右の片方だけが見える組は、まん中の色にする（濃淡を片側へかたよらせない）
 */
export declare function fringe(ys: (x: number) => number, { half, seen }?: {
    half?: number | undefined;
    seen?: readonly [number, number] | undefined;
}): Sheet[];
/** まるい前髪の毛先の弧 */
export declare const ROUND_Y: (x: number) => number;
