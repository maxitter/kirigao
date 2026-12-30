/**
 * 役割: 顔まわり（ほおに沿って下りる毛束）
 * 入出力: FACE_LOCK・LOCK_TOP → うしろ髪が横に無い時の毛束と、こめかみの影をかくす紙 / frontLock(shape) → 横をおろしたうしろ髪と組む時の3枚
 */
import { CHEEK_HAIR } from '../base.ts';
import { faceX } from './faceEdge.ts';
import { pairOf, r2, type Sheet } from './sheet.ts';

/** 顔まわりの、ほおに沿って（顔の紙の内がわで）下りる毛束 */
export const FACE_LOCK: Sheet = pairOf(0, 'M78.2 34 C78.4 37 78.4 40 78.3 43 C78.3 50 75 55.8 68.2 60 C70 56.4 71.2 52 71.4 47 C71.4 44.6 71.3 42.4 71.5 40 L78.3 37 L78.2 34 Z');
/**
 * 横をおろしたうしろ髪と組む時の顔まわりの束: 頭のてっぺんからこめかみを通って、うしろ髪の手前をほおに沿って下り、ほおの高さで細く終わる（うしろ髪より短い段）。
 *   [影を落とす紙（こめかみから下だけ。前髪の下に敷く。上のはしは束の中から始めて、影が細くなって消える）, こめかみから上の影を落とす紙（髪の上だけ。下のはしは束の中へ入って、影が細くなって消える）, 束（明るい色。すぐ上に重ねる）]。明るい色 ＋ 紙の影でうしろ髪と分ける
 *   先は顔のふちの内がわ（base.ts の CHEEK_HAIR）に置く（ほおの細い輪郭でも、顔の外・うしろ髪の上に浮かない）
 */
const { TIP_Y: LOCK_TIP_Y, IN: LOCK_IN, HALF: LOCK_HALF } = CHEEK_HAIR;
export const frontLock = (shape: number): readonly [Sheet, Sheet, Sheet] => {
  const tx = Math.min(50 + LOCK_HALF, r2(faceX(shape, LOCK_TIP_Y) - LOCK_IN));
  const low = `C76.9 52.6 ${r2(tx + 4)} 57.4 ${tx} ${LOCK_TIP_Y} C${r2(tx + 1.8)} 57.2 70.9 52.6 71 47`;
  const lock = pairOf(1, `M57.5 11 C70 14.6 78.6 28 77.2 46.4 ${low} C71.1 34 65.6 21 54.6 11 Z`);
  return [
    pairOf(1, `M73.4 34 C75.4 37.6 77 42 77.2 46.4 ${low} L71.4 42 Z`),
    { ...pairOf(1, 'M57.5 11 C70 14.6 77.9 26.4 77.4 38 C77 41 75.2 42.6 71.4 43 C69.6 32.6 64.4 20 54.6 11 Z'), lift: 0.9, within: 'M10 -20 L90 -20 L90 43 L10 43 Z' },
    { ...lock, lift: 0 },
  ];
};
/** そのこめかみの所だけ（影なし）。毛束の影をかくす */
export const LOCK_TOP: Sheet = { ...pairOf(0, 'M78.2 34 C78.4 37 78.4 40 78.3 43 C78.3 44.8 78.2 46 77.8 47 L71.4 47 C71.4 44.6 71.3 42.4 71.5 40 L78.3 37 L78.2 34 Z'), lift: 0 };
