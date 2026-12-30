/**
 * 役割: 形で選ぶパーツの、種類の名前の表（読み上げ用。純粋なデータ）。並びは番号と同じ。色の名前は palette.ts。
 * 入出力: BASE_NAMES[part] → 名前の列（形で選ぶパーツだけ）
 */
import { EAR_NAMES, SHAPE_NAMES } from './base.ts';
import type { FacePart } from './code.ts';
import { BEARD_NAMES, CHEEK_NAMES, EARRING_NAMES, GLASSES_NAMES, LINE_NAMES, MOLE_NAMES } from './details.ts';
import { BROW_NAMES, EYE_NAMES, MOUTH_NAMES, NOSE_NAMES } from './features.ts';
import { BACK_NAMES } from './hairBack.ts';
import { FRONT_NAMES } from './hairFront.ts';
import { HAT_NAMES } from './hats.ts';
import { WEAR_NAMES } from './wear.ts';

export const BASE_NAMES: Partial<Record<FacePart, readonly string[]>> = {
  front: FRONT_NAMES,
  back: BACK_NAMES,
  hat: HAT_NAMES,
  shape: SHAPE_NAMES,
  ear: EAR_NAMES,
  brow: BROW_NAMES,
  eye: EYE_NAMES,
  nose: NOSE_NAMES,
  mouth: MOUTH_NAMES,
  cheek: CHEEK_NAMES,
  mole: MOLE_NAMES,
  line: LINE_NAMES,
  glasses: GLASSES_NAMES,
  beard: BEARD_NAMES,
  earring: EARRING_NAMES,
  wear: WEAR_NAMES,
};
