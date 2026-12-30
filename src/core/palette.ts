/**
 * 役割: 似顔絵の色（純粋なデータ）。並びは PARTS（parts.ts）の番号と同じ。色を足すときは「後ろ」に足す（並べ替えると保存済みの顔が変わる）。
 * 入出力: INK（目・口などの線の色）/ SKINS・HAIRS・BGS・CLOTH（服と帽子で共通）・FRAMES（めがね）/ skinShade・skinBlush・hairDeep（派生の色）
 */
import { mix } from './geom.ts';

/** 目・眉の黒い紙（写真の中の絵なので、テーマに関わらず同じ） */
export const INK = '#2B2725';
/** 白い紙（白目・歯・シャツ） */
export const WHITE = '#F6EFE0';

export const SKINS = ['#F8E3CB', '#F5D7B6', '#F1CBA0', '#EBBE8C', '#E0AE7A', '#D19B67', '#BC8454', '#A06C44', '#865739', '#6E452E'] as const;
export const SKIN_NAMES = ['とても明るい', '明るい', 'やや明るい', 'ふつう', 'やや小麦色', '小麦色', '日焼け', '褐色', '濃い褐色', 'とても濃い褐色'] as const;

/** 耳の中・しわなど、肌の上の一段暗い色 */
export const skinShade = (i: number) => (i <= 6 ? mix(SKINS[i], '#A9562F', 0.26) : mix(SKINS[i], '#2E1A12', 0.3));
/** ほっぺの色 */
export const skinBlush = (i: number) => (i <= 5 ? '#DE8468' : i <= 7 ? '#BF5B45' : '#9C4636');
/** 鼻の紙（肌より一段濃いテラコッタ） */
export const noseColor = (i: number) => (i <= 6 ? mix(SKINS[i], '#B5582E', 0.62) : mix(SKINS[i], '#2E1A12', 0.42));
/** 口の紙（赤みのある茶） */
export const lipColor = (i: number) => (i <= 6 ? mix(SKINS[i], '#8E3A26', 0.78) : mix(SKINS[i], '#3A130C', 0.62));

export const HAIRS = [
  '#2F2B29', '#48352B', '#674835', '#8A6547', '#A87E56', '#BCA283', '#D8BA78', '#E6DABD',
  '#8B8883', '#CFCBC1', '#9A5038', '#C87943', '#D796A4', '#8472A6', '#56749E', '#6A937E',
] as const;
export const HAIR_NAMES = ['黒', 'こげ茶', '茶色', '明るい茶色', 'キャラメル', 'ミルクティー', '金', 'プラチナ', 'グレー', 'シルバー', '赤茶', 'オレンジ', 'ピンク', 'むらさき', '青', '緑'] as const;
/** 髪の奥（後ろ髪・影）の色 */
export const hairDeep = (i: number) => mix(HAIRS[i], '#1A1210', 0.2);
/** 髪の上に重ねる紙（毛束）の色。暗い髪は少し明るく、明るい髪は少し暗く */
export const hairLayer = (i: number) => (isLight(HAIRS[i]) ? mix(HAIRS[i], '#3A2A1E', 0.1) : mix(HAIRS[i], '#F6EFE0', 0.09));
/** 眉の色（暗い髪は墨、明るい髪は髪より少し暗く） */
export const browColor = (i: number) => (i <= 1 ? INK : mix(HAIRS[i], INK, 0.42));

export const BGS = [
  '#DDB59E', '#D0A6A2', '#A79EB6', '#8EA7BC', '#8FA892', '#A2AC76', '#D3BD74', '#D2A56F',
  '#DCCFB5', '#A8A59D', '#AD5E45', '#BF9439', '#48668B', '#76824F', '#324467', '#74363A',
] as const;
export const BG_NAMES = ['もも', 'さくら', 'ふじ', 'そら', 'ミント', 'わかくさ', 'レモン', 'あんず', '生成り', 'グレー', 'コーラル', 'からし', '青', '緑', '紺', 'えんじ'] as const;

/** 服・帽子の色 */
export const CLOTH = [
  '#EFE6D2', '#2E2C2B', '#2F3F5E', '#96948E', '#C9B48F', '#74533C', '#A8503C', '#CC9895',
  '#C27A45', '#C9A040', '#6C7848', '#9BB39E', '#4C6C92', '#9CB3C5', '#877693', '#74363A',
] as const;
export const CLOTH_NAMES = ['白', '黒', '紺', 'グレー', 'ベージュ', '茶色', '赤', 'ピンク', 'オレンジ', '黄色', '緑', 'ミント', '青', '水色', 'むらさき', 'えんじ'] as const;

/** めがねの縁 */
export const FRAMES = ['#2B2725', '#6A4631', '#BF9A52', '#A3A6AA', '#B5483C', '#2F3F5E', '#EFE6D2', '#D99AA0'] as const;
export const FRAME_NAMES = ['黒', '茶色', '金', '銀', '赤', '紺', '白', 'ピンク'] as const;

/** Whether a color is light, to choose a mark that stands out on it. */
export function isLight(hexColor: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hexColor.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150;
}

/** The colors of one face. */
export interface FaceColors {
  skin: string;
  hair: string;
  hat: string;
  wear: string;
  glasses: string;
  background: string;
}
/** The names that `colors` accepts. */
export const COLOR_KEYS = ['skin', 'hair', 'hat', 'wear', 'glasses', 'background'] as const satisfies readonly (keyof FaceColors)[];

/** '#rgb'・'#rrggbb' を '#RRGGBB' にそろえる。色として読めなければ例外（SVG の中にそのまま入れるので、ほかの文字は通さない） */
export function hexColor(v: string): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (!m) throw new TypeError(`kirigao: color must be "#rgb" or "#rrggbb", got ${JSON.stringify(v)}`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return `#${h.toUpperCase()}`;
}
const lightness = (hex: string) => [0.299, 0.587, 0.114].reduce((sum, k, i) => sum + k * parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16), 0);

/** 肌の色から、耳の中・ほっぺ・鼻・口の色を決める。指定した色のときは、明るさが近い肌の決まりを使う */
export function skinTones(i: number, custom?: string) {
  if (custom === undefined) return { skin: SKINS[i] as string, shade: skinShade(i), blush: skinBlush(i), nose: noseColor(i), lip: lipColor(i) };
  const l = lightness(custom);
  const dark = l < 130;
  return {
    skin: custom,
    shade: dark ? mix(custom, '#2E1A12', 0.3) : mix(custom, '#A9562F', 0.26),
    blush: l > 154 ? '#DE8468' : l > 107 ? '#BF5B45' : '#9C4636',
    nose: dark ? mix(custom, '#2E1A12', 0.42) : mix(custom, '#B5582E', 0.62),
    lip: dark ? mix(custom, '#3A130C', 0.62) : mix(custom, '#8E3A26', 0.78),
  };
}
/** 髪の色から、奥の髪・毛束・眉の色を決める */
export function hairTones(i: number, custom?: string) {
  if (custom === undefined) return { hair: HAIRS[i] as string, deep: hairDeep(i), layer: hairLayer(i), brow: browColor(i) };
  return {
    hair: custom,
    deep: mix(custom, '#1A1210', 0.2),
    layer: isLight(custom) ? mix(custom, '#3A2A1E', 0.1) : mix(custom, '#F6EFE0', 0.09),
    brow: lightness(custom) < 68 ? INK : mix(custom, INK, 0.42),
  };
}
