/**
 * 役割: 配色のセット（パレット）。何人並べても、少ない色でまとまって見えるように、肌・髪・服・めがね・背景の色を決める（純粋な関数とデータ）。
 * 入出力:
 *   PALETTES … 用意してある配色（名前 → Palette）
 *   paletteColors(face, palette) → FaceColors（faceSvg の colors にそのまま渡せる）。palette は PALETTES の名前か、自分で作った Palette
 *     同じ顔と同じ配色なら、いつも同じ色。色の番号（skin・hairColor・wearColor・hatColor・glassesColor・bg）から選び、となり合う色と近すぎる色は除く
 *     肌は、もとの肌の明るさの順を保つ（明るい肌の人は明るい側、濃い肌の人は濃い側の色になる）
 */
import type { Face } from './code.ts';
import { type FaceColors } from './palette.ts';
/** Colors for a whole crowd. Each list needs at least one `#rgb` or `#rrggbb`. */
export interface Palette {
    /** From light to dark. */
    skin: readonly string[];
    hair: readonly string[];
    /** Clothes and hats. */
    cloth: readonly string[];
    glasses: readonly string[];
    background: readonly string[];
}
/** The palettes that come with kirigao. */
export declare const PALETTES: {
    /** 2色刷りの紙もの。朱・藍・山吹 */
    readonly riso: {
        readonly skin: readonly ["#FFDCC8", "#F6B598", "#B9654A"];
        readonly hair: readonly ["#27408F", "#1D2233", "#F0523D"];
        readonly cloth: readonly ["#F0523D", "#27408F", "#FBF1DC", "#FFC22E"];
        readonly glasses: readonly ["#1D2233"];
        readonly background: readonly ["#FFC22E", "#F9A79B", "#8DB4E2", "#F4E4C4"];
    };
    /** 夕焼けから夜へ。もも・朱・えんじ・紺 */
    readonly sunset: {
        readonly skin: readonly ["#FFE0C7", "#EDAA82", "#99523F"];
        readonly hair: readonly ["#3B1F3D", "#7D2B45", "#F2913D"];
        readonly cloth: readonly ["#FFF0DA", "#D93F4C", "#3B1F3D", "#F2913D"];
        readonly glasses: readonly ["#3B1F3D", "#FFF0DA"];
        readonly background: readonly ["#FF8A5C", "#F7B84B", "#E05D6F", "#6B3A66"];
    };
    /** 森と土。深い緑・苔・れんが・生成り */
    readonly forest: {
        readonly skin: readonly ["#F6DCC0", "#D9A077", "#7F4B34"];
        readonly hair: readonly ["#22302A", "#6E3B26", "#C98B3C"];
        readonly cloth: readonly ["#F3E9D2", "#C4512D", "#22483C", "#D9A441"];
        readonly glasses: readonly ["#22302A", "#C98B3C"];
        readonly background: readonly ["#8FA876", "#2F6B57", "#D8C79A", "#B9CDB4"];
    };
    /** ソーダ水とさくらんぼ。青緑・水色・赤・クリーム */
    readonly soda: {
        readonly skin: readonly ["#FFE3D0", "#EFB592", "#A2624A"];
        readonly hair: readonly ["#17404D", "#D9414E", "#7A4A3A"];
        readonly cloth: readonly ["#FFF7E6", "#D9414E", "#17404D", "#F7C95C"];
        readonly glasses: readonly ["#17404D", "#D9414E"];
        readonly background: readonly ["#5FC2BA", "#A9DDE0", "#F7C95C", "#FBB7A7"];
    };
    /** 洗いざらしの淡い色。桃・若草・藤・空 */
    readonly milk: {
        readonly skin: readonly ["#FFEADB", "#F0C5A8", "#B07C62"];
        readonly hair: readonly ["#5D5063", "#96715F", "#C9927E"];
        readonly cloth: readonly ["#FFFAF0", "#F29F9B", "#7FA9A3", "#8E88BD"];
        readonly glasses: readonly ["#5D5063"];
        readonly background: readonly ["#F3B7AF", "#B7D8B9", "#D8D2EC", "#F4D98A", "#C6DEEA"];
    };
    /** 夜の街の明かり。紺の地に、桃・水色・黄 */
    readonly neon: {
        readonly skin: readonly ["#FFD3BF", "#E39A83", "#8F5358"];
        readonly hair: readonly ["#FF5D8F", "#49D3D8", "#FFD25C", "#8C7BFF"];
        readonly cloth: readonly ["#F7F3FF", "#49D3D8", "#FF5D8F", "#FFD25C"];
        readonly glasses: readonly ["#F7F3FF", "#17143A"];
        readonly background: readonly ["#1E1B4B", "#3A2A7C", "#123F63", "#5B2466"];
    };
    /** 藍染め。藍の濃淡と白、差し色に柿 */
    readonly indigo: {
        readonly skin: readonly ["#F7E3D0", "#DDAE8C", "#875844"];
        readonly hair: readonly ["#14213D", "#2F4B7C", "#5C6F8F"];
        readonly cloth: readonly ["#F8F4EA", "#1F3A68", "#E07A3F", "#7FA3CC"];
        readonly glasses: readonly ["#14213D", "#E07A3F"];
        readonly background: readonly ["#A9C3DF", "#3E669C", "#E4DCCB", "#CFDDEA"];
    };
    /** 墨の濃淡に、朱を1色 */
    readonly ink: {
        readonly skin: readonly ["#F6F1E8", "#D8D0C4", "#8F867C"];
        readonly hair: readonly ["#1F1D1C", "#4C4845", "#A39B91"];
        readonly cloth: readonly ["#D6402B", "#1F1D1C", "#FBF7EF", "#6E6862"];
        readonly glasses: readonly ["#1F1D1C", "#D6402B"];
        readonly background: readonly ["#D9D2C6", "#B9B1A5", "#ECE6DB", "#D6402B"];
    };
};
export type PaletteName = keyof typeof PALETTES;
export declare function paletteColors(face: Pick<Face, 'skin' | 'hairColor' | 'wearColor' | 'hatColor' | 'glassesColor' | 'bg' | 'hat'>, palette: Palette | PaletteName): FaceColors;
