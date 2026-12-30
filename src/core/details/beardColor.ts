/**
 * 役割: ひげの色（毛束の明るい紙・暗い紙、肌に生えた短い毛の色）。
 * 入出力: strandTones(hair) → { light, deep } / two(hair, 暗い毛束のパス, 明るい毛束のパス) → 毛束の紙2枚（暗い → 明るい）/ shortHair(hair, skin) → 短い毛の色
 */
import { fill, mix, type Shape } from '../geom.ts';
import { INK, isLight, WHITE } from '../palette.ts';

const DARK = '#1A1210';
/** これより明るい髪（0〜255）は、白を混ぜても差が出ない */
const PALE_HAIR = 215;
/** 毛束の色: 土台（髪の色）に、明るい紙・暗い紙をこれだけ混ぜる（髪の毛束と同じくらいの、ひかえめな差。強いと、ひげだけ細かい絵に見える） */
const STRAND_LIGHT = 0.13;
const STRAND_DEEP = 0.2;

/** 毛束の2色: light = 明るい紙・deep = 暗い紙（首にかかる分の色にも使う） */
export function strandTones(hair: string): { light: string; deep: string } {
  const bright = isLight(hair);
  // 白に近い髪では、明るい紙が土台に溶ける。少しだけ暗い紙にする
  const pale = luma(hair) > PALE_HAIR;
  return { light: pale ? mix(hair, DARK, 0.06) : bright ? mix(hair, WHITE, 0.24) : mix(hair, WHITE, STRAND_LIGHT), deep: mix(hair, DARK, bright ? 0.1 : STRAND_DEEP) };
}
/** 毛束の紙2枚（暗い紙 → 明るい紙） */
export const two = (hair: string, dark: string, pale: string): Shape[] => {
  const { light, deep } = strandTones(hair);
  return [fill(dark, deep), fill(pale, light)];
};

/** 色の明るさ（0〜255） */
export const luma = (hex: string) => [1, 3, 5].reduce((sum, i, k) => sum + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0);
/**
 * 肌に生えた短い毛の色（無精ひげ・うすい口ひげ）: 髪の色から作り、肌と明るさが近いときははなれるまで動かす（肌にとけて消えない）。
 *   明るい肌では暗い方へ。暗い肌（DARK_SKIN より暗い）で髪がはっきり明るい（LIGHT_HAIR より差がある）ときだけ、明るい方へ（茶色の髪を白髪に見せない）
 */
const SHORT_GAP = 80;
const DARK_SKIN = 130;
const LIGHT_HAIR = 40;
export function shortHair(hair: string, skin: string): string {
  const up = luma(skin) < DARK_SKIN && luma(hair) > luma(skin) + LIGHT_HAIR;
  let f = up ? hair : mix(hair, INK, 0.2);
  for (let i = 0; i < 6 && Math.abs(luma(skin) - luma(f)) < SHORT_GAP; i++) f = mix(f, up ? WHITE : INK, 0.25);
  return f;
}
