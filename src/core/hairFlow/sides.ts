/**
 * 役割: 横の髪の紙（もみあげ・その影・ふちをおおう紙・短い前髪とマッシュの横の髪）
 * 入出力: sides(y, edge?) → もみあげの3枚 [影を落とす紙, 本体, ふち]（y = 前髪のはしの高さ）/ sideCast・sideRound・roundCast → 影や形のパスと紙
 *   SIDE・SIDE_FLAT・RIM ほか → 決まった形の紙。hairFlow.ts・short.ts・free.ts は、同じ物かどうか（===）で見分けて差しかえるので、写しを作らない
 *   isSide・isRim → 横の髪の紙か / flipSheet → 左右を返した紙（左右対称の横の髪は、そのまま）
 */
import { flip } from '../geom.ts';
import { pairOf, upTo, type Sheet } from './sheet.ts';

/**
 * もみあげ（右）: 上の輪郭に沿う三日月形の毛束。土台の先と下敷きの先をおおって、耳の前で1つのとがった先にする（いちばん奥に置く）。
 *   根もとは上の輪郭へ細く消える（こめかみに横の切れ目を作らない）。内のふちは、耳の上のふちまで顔の紙の上を通る（髪・顔・耳の間に背景をのぞかせない）
 */
const SIDE_IN = 'C73.2 53.4 72 51.4 71.5 48.6 C70.8 45 71 41 72.3 37 C73.6 33.4 75 30 75.6 26';
/** 外のふちは、土台の外のふちより 0.9 内（影を土台の上におさめる。頭の外へ出すと、毛先を収める形の始まる高さ〔CAP_Y〕から急に濃いすじが出る） */
export const SIDE_OUT = 'M75.6 26 C77.4 31 78.4 37 78.3 43 C78.1 47.6 77 51.4 74.6 54.6';
export const SIDE_R = `${SIDE_OUT} ${SIDE_IN} Z`;
/** 土台の外のふちに落ちたもみあげの影と、下からのぞく明るい毛束の細いすじをおおう紙（影なし・髪の色） */
export const rim = (d: string): Sheet => ({ ...pairOf(0, d), lift: 0, w: 1.2 });
export const RIM: Sheet = rim('M71.1 24.1 C76.3 28.9 79.35 35.5 79.2 43 C79.05 46.3 77.9 49.3 75.6 52.2 C76.8 49 77.4 46.4 77 43 C76.4 36 74.6 29.6 71.1 24.1 Z');
/** 上がふくらんだ輪郭（七三分け）のふち */
export const RIM_PART: Sheet = rim('M66 15.6 C75.4 19.8 79.6 32 79.2 43 C79.05 46.3 77.9 49.3 75.6 52.2 C76.8 49 77.4 46.4 77 43 C76.6 34 74 24 66 15.6 Z');
/** つんつんのもみあげのふち（外の線がこめかみでふくらまない） */
export const RIM_SPIKY: Sheet = rim('M77.8 27.6 C79 31 78.8 37.4 78.1 43 C77.8 46.6 77 49.6 75.4 52.4 C76.4 49 76.9 46.4 76.4 43 C76.2 36 76.4 31 77.8 27.6 Z');
export const SIDE: Sheet = pairOf(0, SIDE_R);
/**
 * もみあげの影を落とす紙（すぐ上に同じもみあげを影なしで重ねる）: 内のふちを、高さ y（前髪のはし・生えぎわの横の終わり）より上で外へにがす。
 *   影が出るのは肌の上だけ。髪の上に影を落とすと、左のこめかみだけに途中で始まる細い濃い線が見える（影は右下へずれるので右には出ない）
 */
export const sideCast = (y: number): Sheet => {
  // もみあげの内のふち（SIDE_IN の2つ目の曲線）を、高さ y で切る
  const curve = [70.8, 45, 71, 41, 72.3, 37] as const;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (upTo([71.5, 48.6], curve, mid)[2] > y) lo = mid;
    else hi = mid;
  }
  const [d, x, end] = upTo([71.5, 48.6], curve, lo);
  return pairOf(0, `${SIDE_OUT} C73.2 53.4 72 51.4 71.5 48.6 ${d} L${x + 5} ${end - 1.6} L77 ${end - 6} L75.6 26 Z`);
};
export const SIDE_FLAT: Sheet = { ...SIDE, lift: 0 };
export const sides = (y: number, edge: Sheet = RIM): Sheet[] => [sideCast(y), SIDE_FLAT, edge];

/** 短い前髪の横の髪（sideRound）の内のふちが、前髪のはしに合う所（まん中からの距離） */
export const ROUND_IN = 11.2;
/** 短い前髪の横の髪: 前髪のはしへ、丸くつながる（額の角を四角い窓にしない・前髪のはしの下に暗いすき間を見せない）。y = 前髪のはしの高さ */
export const sideRound = (y: number) => `${SIDE_OUT} C73.2 53.4 72 51.4 71.5 48.6 C71 ${y + 5.1} 69 ${y + 0.5} ${50 + ROUND_IN} ${y} C61.1 ${y - 9} 59.4 ${y - 18} 52.6 11 C62 12 71 17 75.6 26 Z`;
/** その影を落とす紙: 内のふちを前髪のはしのすぐ上で外へにがす（影は肌の上にだけ） */
export const roundCast = (y: number) => `${SIDE_OUT} C73.2 53.4 72 51.4 71.5 48.6 C71 ${y + 5.1} 69 ${y + 0.5} ${50 + ROUND_IN} ${y} L66 ${y - 3} L75.6 26 Z`;

/** マッシュの横の髪（右）: 前髪の毛先の弧から、そのまま耳の上まで丸く続く1枚。土台の下のふちをおおう */
export const RIM_MASH: Sheet = rim('M71 19 C77.4 25 80.6 34 80 44.4 C79.8 47.8 79 50.6 77.6 52.4 C78 50 78.4 47 78.4 44 C78.6 34 76 25 71 19 Z');
export const MASH_SIDE = pairOf(0, 'M71 19 C76.6 25 79.7 34 79.1 44.2 C78.9 47.8 78.4 50.8 77.2 52.9 C74.8 53.8 70.8 51.4 66.6 48.1 C69 41 71 30 71 19 Z');
/** うしろ髪と重ねるときのマッシュの横の髪: 下はつなぎの紙の中で終わる */
export const MASH_JOINED = pairOf(0, 'M71 19 C76.6 25 79.7 34 79.1 44.2 L79 47.6 L71 48.6 C70 48.8 68.4 48.5 66.6 48 C69 41 71 30 71 19 Z');
/** マッシュの横の髪（MASH_SEAM）の内のふちが、前髪のはしに合う所（まん中からの距離） */
export const MASH_IN = 15.3;
/** マッシュの横の髪の内のふち（前髪の帯の上）に落ちた影をおおう帯（影なし・髪の色。左だけに影の線が出るため） */
export const MASH_SEAM: Sheet = { ...pairOf(0, `M71.6 18 C71.6 30 69.8 41 67.4 48.2 L${50 + MASH_IN} 47.6 C67.4 41 69.2 30 69.2 18 Z`), lift: 0 };

/** 横の髪の紙（もみあげ・そのふちをおおう紙）か */
export const isSide = (s: Sheet) => s === MASH_SIDE || s === MASH_JOINED || s.d.startsWith(SIDE_OUT);
export const isRim = (s: Sheet) => s === RIM || s === RIM_MASH || s === RIM_PART || s === RIM_SPIKY;
/** 左右を返す（もみあげは左右対称なので、そのまま） */
export const flipSheet = (s: Sheet): Sheet => (isSide(s) || isRim(s) ? s : { ...s, d: flip(s.d), ...(s.within ? { within: flip(s.within) } : {}) });
