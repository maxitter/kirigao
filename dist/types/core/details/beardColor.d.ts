/**
 * 役割: ひげの色（毛束の明るい紙・暗い紙、肌に生えた短い毛の色）。
 * 入出力: strandTones(hair) → { light, deep } / two(hair, 暗い毛束のパス, 明るい毛束のパス) → 毛束の紙2枚（暗い → 明るい）/ shortHair(hair, skin) → 短い毛の色
 */
import { type Shape } from '../geom.ts';
/** 毛束の2色: light = 明るい紙・deep = 暗い紙（首にかかる分の色にも使う） */
export declare function strandTones(hair: string): {
    light: string;
    deep: string;
};
/** 毛束の紙2枚（暗い紙 → 明るい紙） */
export declare const two: (hair: string, dark: string, pale: string) => Shape[];
/** 色の明るさ（0〜255） */
export declare const luma: (hex: string) => number;
export declare function shortHair(hair: string, skin: string): string;
