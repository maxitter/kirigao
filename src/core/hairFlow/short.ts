/**
 * 役割: ベリーショートのもみあげと額の毛先（うすい版と、ほかの前髪と同じ厚みの版）
 * 入出力: SIDE_SHORT_CAST・SIDE_SHORT・RIM_SHORT・SHORT_TUFTS → うすい版の紙
 *   shaped(sheets, shape) → もみあげの先を、輪郭に合わせた紙に差しかえる / thickSheets(sheets) → 厚い版に差しかえる（ほかの前髪の紙は、そのまま）
 */
import { faceX } from './faceEdge.ts';
import { pairOf, r2, type Sheet, type Spine } from './sheet.ts';
import { RIM, rim, SIDE_FLAT, sideCast } from './sides.ts';
import { tufts } from './tufts.ts';

/**
 * ごく短いもみあげ（ベリーショート）: hairFront.ts の TOP_SHORT と同じ線で頭に沿って下り、耳の前で細くなって顔のふちの線の上で終わる。
 *   外のふちは、こめかみ（高さ 40）から内へ折らずにまっすぐ下り、先（73.3, 50.6 ＝ 耳のつけ根のすぐ上の顔のふち）で終わる。頭のふちからの出は下へ行くほど小さく（1.8 → 0）。
 *     こめかみで内へ折ると、外の線に段ができ、先が顔の内に入って外に肌のすき間が見える。先を頭の外に下げない・丸めない。
 *   内のふちは、土台の下敷き（頭の大きさの写し）の生えぎわまでおおう（こめかみに段を作らない）。
 *   紙は3枚: 影を落とす紙（SIDE_SHORT_CAST。外のふちを 1 内へにがし、先も 2 手前で終える ＝ 影は肌の上にだけ。内のふちは上の紙と同じ線）
 *     ＋ その上の影の無い紙（SIDE_SHORT）＋ ふちの紙（RIM_SHORT。高さ 43 までは土台と同じ線。ふちどりが太い分、そこから下へ行くほど 0.4 内へ寄せて、外の線に太さの段を作らない）
 */
const SHORT_INNER = 'C72.5 49.7 71.5 48.2 70.95 46.4 C70.5 44.6 70.1 43.2 70 42 C69.8 36.8 69.8 31.8 69.59 27.3 Z';
export const SIDE_SHORT_CAST: Sheet = pairOf(0, 'M72.6 33 C73.3 35.2 73.74 37.6 73.7 40 C73.7 41.4 73.2 42.8 72.7 43.8 C72.6 45.4 72.62 46.8 72.52 47.8 C72.47 48.3 72.36 48.7 72.16 49.05 C71.69 48.29 71.25 47.39 70.95 46.40 C70.5 44.6 70.1 43.2 70 42 L72.6 38.6 L72.6 33 Z');
export const SIDE_SHORT: Sheet = { ...pairOf(0, `M69.59 27.3 C72.31 30.88 73.78 35.28 73.7 40 C73.68 42.8 73.74 45.4 73.72 47.6 C73.7 48.8 73.55 49.8 73.3 50.6 ${SHORT_INNER}`), lift: 0 };
export const RIM_SHORT: Sheet = rim('M69.59 27.3 C72.31 30.88 73.78 35.28 73.7 40 L73.7 43 C73.66 44.6 73.5 46.2 73.32 47.6 C73 45.2 72.75 42.6 72.7 40 C72.7 35.4 71.6 31 69.59 27.3 Z');

/**
 * ベリーショートの額の毛先: 太い毛束3つ。左の生えぎわの角から右の角まで続き、切れこみは深い（まん中だけに浅い先が並ぶと、切りそこねた線に見える）。
 *   うすいもみあげ（SIDE_SHORT）・ほかの前髪と同じもみあげ（SIDE。厚い版）で、こめかみのはしだけちがう（はしを横の髪の内のふちに重ねる。段を作らない）
 */
const shortTufts = (temple: Spine): Sheet[] => tufts([31.2, 34.4], [[40.4, 36.6, 1, 42.6, 31], [53.2, 37.4, 0, 55.4, 30.8], [66, 36.6, 2, 68.8, 35.4]], { temple });
export const SHORT_TUFTS = shortTufts([[73, 41.6], [70.3, 41.2], [69.6, 38]]);
const SHORT_TUFTS_THICK = shortTufts([[76, 45], [72, 44], [70.4, 38.6]]);

/**
 * ベリーショートのもみあげの先は、輪郭ごとに顔のふちのすぐ内（SHORT_TIP_IN）で終える。
 *   先の置き場所を1つに決めると、ほおの細い輪郭（ほっそり）では先が顔の外にぶら下がり、ほおの広い輪郭（まんまる）では先の外に肌のすき間が残る
 */
const SHORT_TIP_Y = 50.6;
const SHORT_TIP_IN = 0.25;
const sideShort = (shape: number): Sheet => {
  const tx = r2(faceX(shape, SHORT_TIP_Y) - SHORT_TIP_IN);
  return { ...pairOf(0, `M69.59 27.3 C72.31 30.88 73.78 35.28 73.7 40 C73.68 42.8 73.74 45.4 73.72 47.6 C73.7 48.8 ${r2(tx + 0.25)} 49.8 ${tx} ${SHORT_TIP_Y} ${SHORT_INNER}`), lift: 0 };
};
export const shaped = (sheets: Sheet[] | undefined, shape: number): Sheet[] | undefined => sheets?.map((s) => (s === SIDE_SHORT ? sideShort(shape) : s));
/** ベリーショートをほかの前髪と同じ厚みで描くとき（hairFront.ts の TOP_SHORT）: もみあげもほかの前髪と同じ紙 */
export const thickSheets = (sheets: Sheet[]): Sheet[] =>
  sheets.map((s) => (s === SIDE_SHORT_CAST ? sideCast(40) : s === SIDE_SHORT ? SIDE_FLAT : s === RIM_SHORT ? RIM : SHORT_TUFTS.includes(s) ? SHORT_TUFTS_THICK[SHORT_TUFTS.indexOf(s)] : s));
