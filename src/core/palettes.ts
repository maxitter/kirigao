/**
 * 役割: 配色のセット（パレット）。何人並べても、少ない色でまとまって見えるように、肌・髪・服・めがね・背景の色を決める（純粋な関数とデータ）。
 * 入出力:
 *   PALETTES … 用意してある配色（名前 → Palette）
 *   paletteColors(face, palette) → FaceColors（faceSvg の colors にそのまま渡せる）。palette は PALETTES の名前か、自分で作った Palette
 *     同じ顔と同じ配色なら、いつも同じ色。色の番号（skin・hairColor・wearColor・hatColor・glassesColor・bg）から選び、となり合う色と近すぎる色は除く
 *     肌は、もとの肌の明るさの順を保つ（明るい肌の人は明るい側、濃い肌の人は濃い側の色になる）
 */
import type { Face } from './code.ts';
import { hexColor, SKINS, type FaceColors } from './palette.ts';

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
export const PALETTES = {
  /** 2色刷りの紙もの。朱・藍・山吹 */
  riso: {
    skin: ['#FFDCC8', '#F6B598', '#B9654A'],
    hair: ['#27408F', '#1D2233', '#F0523D'],
    cloth: ['#F0523D', '#27408F', '#FBF1DC', '#FFC22E'],
    glasses: ['#1D2233'],
    background: ['#FFC22E', '#F9A79B', '#8DB4E2', '#F4E4C4'],
  },
  /** 夕焼けから夜へ。もも・朱・えんじ・紺 */
  sunset: {
    skin: ['#FFE0C7', '#EDAA82', '#99523F'],
    hair: ['#3B1F3D', '#7D2B45', '#F2913D'],
    cloth: ['#FFF0DA', '#D93F4C', '#3B1F3D', '#F2913D'],
    glasses: ['#3B1F3D', '#FFF0DA'],
    background: ['#FF8A5C', '#F7B84B', '#E05D6F', '#6B3A66'],
  },
  /** 森と土。深い緑・苔・れんが・生成り */
  forest: {
    skin: ['#F6DCC0', '#D9A077', '#7F4B34'],
    hair: ['#22302A', '#6E3B26', '#C98B3C'],
    cloth: ['#F3E9D2', '#C4512D', '#22483C', '#D9A441'],
    glasses: ['#22302A', '#C98B3C'],
    background: ['#8FA876', '#2F6B57', '#D8C79A', '#B9CDB4'],
  },
  /** ソーダ水とさくらんぼ。青緑・水色・赤・クリーム */
  soda: {
    skin: ['#FFE3D0', '#EFB592', '#A2624A'],
    hair: ['#17404D', '#D9414E', '#7A4A3A'],
    cloth: ['#FFF7E6', '#D9414E', '#17404D', '#F7C95C'],
    glasses: ['#17404D', '#D9414E'],
    background: ['#5FC2BA', '#A9DDE0', '#F7C95C', '#FBB7A7'],
  },
  /** 洗いざらしの淡い色。桃・若草・藤・空 */
  milk: {
    skin: ['#FFEADB', '#F0C5A8', '#B07C62'],
    hair: ['#5D5063', '#96715F', '#C9927E'],
    cloth: ['#FFFAF0', '#F29F9B', '#7FA9A3', '#8E88BD'],
    glasses: ['#5D5063'],
    background: ['#F3B7AF', '#B7D8B9', '#D8D2EC', '#F4D98A', '#C6DEEA'],
  },
  /** 夜の街の明かり。紺の地に、桃・水色・黄 */
  neon: {
    skin: ['#FFD3BF', '#E39A83', '#8F5358'],
    hair: ['#FF5D8F', '#49D3D8', '#FFD25C', '#8C7BFF'],
    cloth: ['#F7F3FF', '#49D3D8', '#FF5D8F', '#FFD25C'],
    glasses: ['#F7F3FF', '#17143A'],
    background: ['#1E1B4B', '#3A2A7C', '#123F63', '#5B2466'],
  },
  /** 藍染め。藍の濃淡と白、差し色に柿 */
  indigo: {
    skin: ['#F7E3D0', '#DDAE8C', '#875844'],
    hair: ['#14213D', '#2F4B7C', '#5C6F8F'],
    cloth: ['#F8F4EA', '#1F3A68', '#E07A3F', '#7FA3CC'],
    glasses: ['#14213D', '#E07A3F'],
    background: ['#A9C3DF', '#3E669C', '#E4DCCB', '#CFDDEA'],
  },
  /** 墨の濃淡に、朱を1色 */
  ink: {
    skin: ['#F6F1E8', '#D8D0C4', '#8F867C'],
    hair: ['#1F1D1C', '#4C4845', '#A39B91'],
    cloth: ['#D6402B', '#1F1D1C', '#FBF7EF', '#6E6862'],
    glasses: ['#1F1D1C', '#D6402B'],
    background: ['#D9D2C6', '#B9B1A5', '#ECE6DB', '#D6402B'],
  },
} as const satisfies Record<string, Palette>;
export type PaletteName = keyof typeof PALETTES;

/** 見た目の近さを測るための座標（OKLab） */
const labs = new Map<string, readonly [number, number, number]>();
function lab(hex: string): readonly [number, number, number] {
  const known = labs.get(hex);
  if (known) return known;
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const out = [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s] as const;
  if (labs.size > 500) labs.clear();
  labs.set(hex, out);
  return out;
}
const apart = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

/** となり合う紙が見分けられる、色の離れ具合 */
const CLEAR = 0.13;
/** 背景と肌。間に髪と影が入るので、少し近くても見分けられる */
const CLEAR_BACK = 0.09;

/** others のどれとも離れている色のうち、n 番目。無ければ、いちばん離れている色（先に絞ってから番号で選ぶ。番号で始めて次へ送ると、同じ色にかたよる） */
function pick(list: readonly string[], n: number, others: readonly string[], room = CLEAR): string {
  const near = (c: string) => Math.min(...others.map((o) => apart(c, o)));
  const clear = list.filter((c) => near(c) >= room);
  return clear.length ? clear[n % clear.length] : list.reduce((a, b) => (near(b) > near(a) ? b : a));
}

export function paletteColors(face: Pick<Face, 'skin' | 'hairColor' | 'wearColor' | 'hatColor' | 'glassesColor' | 'bg' | 'hat'>, palette: Palette | PaletteName): FaceColors {
  const p: Palette | undefined = typeof palette === 'string' ? (Object.hasOwn(PALETTES, palette) ? PALETTES[palette] : undefined) : palette;
  if (!p) throw new TypeError(`kirigao: unknown palette ${JSON.stringify(palette)}`);
  const list = (key: keyof Palette) => {
    const colors = p[key];
    if (!Array.isArray(colors) || !colors.length) throw new TypeError(`kirigao: palette.${key} must list at least one color`);
    return Array.from(colors, (c, i) => {
      if (typeof c !== 'string') throw new TypeError(`kirigao: palette.${key}[${i}] must be a color string`);
      return hexColor(c);
    });
  };
  const skins = list('skin');
  const skin = skins[Math.min(skins.length - 1, Math.floor((face.skin / SKINS.length) * skins.length))];
  // 広い面から決める。背景をあとに回すと、髪や服と離れた1色にかたよる。
  // どの段でも、このあと決める紙に見分けられる色が残る物だけから選ぶ（自作の配色で、避けられる同じ色のとなり合わせを作らない）
  const [hairs, cloths, backs] = [list('hair'), list('cloth'), list('background')];
  const clear = (c: string, ...others: string[]) => others.every((o) => apart(c, o) >= CLEAR);
  const hatLeft = (back: string, hair: string, wear: string) => !face.hat || cloths.some((c) => clear(c, skin, back, hair, wear));
  const clothLeft = (back: string, hair: string) => cloths.some((c) => clear(c, skin, back, hair) && hatLeft(back, hair, c));
  const hairLeft = (back: string) => hairs.some((h) => clear(h, skin, back) && clothLeft(back, h));
  const keep = (colors: readonly string[], ok: (c: string) => boolean) => {
    const good = colors.filter(ok);
    return good.length ? good : colors;
  };
  const background = pick(keep(backs, hairLeft), face.bg, [skin], CLEAR_BACK);
  const hair = pick(keep(hairs, (h) => clear(h, skin, background) && clothLeft(background, h)), face.hairColor, [skin, background]);
  const wear = pick(keep(cloths, (c) => clear(c, skin, hair, background) && hatLeft(background, hair, c)), face.wearColor, [skin, hair, background]);
  const hat = pick(cloths, face.hatColor, [skin, hair, wear, background]);
  const glasses = pick(list('glasses'), face.glassesColor, [skin]);
  return { skin, hair, hat, wear, glasses, background };
}
