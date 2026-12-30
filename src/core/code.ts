/**
 * 役割: 顔のデータ（Face）と、保存・受け渡し用の短い符号（code）の変換（純粋な関数）。
 *   符号は「f2」＋32文字（PARTS の順に、番号を36進1文字ずつ）。URL・ファイル名・データベースにそのまま入る。入りきらない顔だけ「f3」になる（codec）。
 * 入出力:
 *   Face … パーツ名 → 番号 / FacePart / countOf(part) → 種類の数 / NEUTRAL（微調整の標準 = 3）
 *   faceOf(code) → Face | null（符号でなければ null）/ faceId(face) → 符号
 *   fillFace(some) → Face（足りないパーツは標準で補い、範囲の外の番号は範囲に収める。範囲の外・知らない名前は console.warn。物でなければ TypeError）
 *   BASE … すべて標準の顔（髪なし）。{ ...BASE, front: 3 } のように使う
 */
import { PARTS } from './parts.ts';

/** The name of a part, such as `front` (bangs) or `glasses`. */
export type FacePart = (typeof PARTS)[number][0];
/**
 * A face: one number per part. `0` is "none" for things that can be left off. `countOf(part)` tells how many kinds there are.
 * Positions and sizes go from 0 to 6, with 3 in the middle.
 */
export type Face = {
  /** Bangs */
  front: number;
  /** Back hair */
  back: number;
  /** Hair color */
  hairColor: number;
  /** Hats and hair accessories */
  hat: number;
  /** Color of the hat */
  hatColor: number;
  /** Face shape */
  shape: number;
  /** Skin color, from light to dark */
  skin: number;
  /** Ears */
  ear: number;
  /** Eyebrows */
  brow: number;
  /** Height of the eyebrows */
  browY: number;
  /** Tilt of the eyebrows */
  browTilt: number;
  /** Eyes */
  eye: number;
  /** Height of the eyes */
  eyeY: number;
  /** Space between the eyes */
  eyeGap: number;
  /** Size of the eyes */
  eyeSize: number;
  /** Tilt of the eyes */
  eyeTilt: number;
  /** Nose */
  nose: number;
  /** Height of the nose */
  noseY: number;
  /** Size of the nose */
  noseSize: number;
  /** Mouth */
  mouth: number;
  /** Height of the mouth */
  mouthY: number;
  /** Size of the mouth */
  mouthSize: number;
  /** Blush and freckles */
  cheek: number;
  /** Mole */
  mole: number;
  /** Lines on the face */
  line: number;
  /** Glasses */
  glasses: number;
  /** Color of the frames */
  glassesColor: number;
  /** Beard and mustache */
  beard: number;
  /** Earrings */
  earring: number;
  /** Clothes */
  wear: number;
  /** Color of the clothes */
  wearColor: number;
  /** Background color */
  bg: number;
};

/** The middle of every position and size (0–6). */
export const NEUTRAL = 3;
/** The parts that are positions and sizes. */
export const ADJUST_PARTS = ['browY', 'browTilt', 'eyeY', 'eyeGap', 'eyeSize', 'eyeTilt', 'noseY', 'noseSize', 'mouthY', 'mouthSize'] as const satisfies readonly FacePart[];

const COUNTS = Object.fromEntries(PARTS) as Record<FacePart, number>;
/** How many kinds a part has. Valid numbers are `0` to `countOf(part) - 1`. */
export const countOf = (part: FacePart) => COUNTS[part];

/** The default face. It has no hair. */
export const BASE: Face = Object.freeze(
  Object.fromEntries(PARTS.map(([part]) => [part, (ADJUST_PARTS as readonly string[]).includes(part) ? NEUTRAL : 0])) as Face,
);

/** f2 に入る物（はじめの32のパーツ・36種類まで）。配った符号が読めなくなるので、変えない */
const [F2_PARTS, F2_KINDS] = [32, 36];

export interface Codec {
  write(face: Record<string, number>): string;
  read(code: unknown): Record<string, number> | null;
}

/**
 * 符号の読み書き。
 *   f2 … 1パーツ1文字（36進）で32パーツ。入る顔は、いつもこちらで書く（同じ顔は、いつまでも同じ符号）
 *   f3 … 1パーツ2文字。f2 に入らない番号（36以上）か、33番目からのパーツを使った顔だけ。パーツが増える前の短い f3 は、足りない所を標準で補う
 */
export function codec(parts: readonly (readonly [string, number])[], base: Readonly<Record<string, number>>): Codec {
  const digits = (n: number, width: number) => n.toString(36).padStart(width, '0');
  return {
    write(face) {
      const small = parts.every(([part], i) => (i < F2_PARTS ? face[part] < F2_KINDS : face[part] === base[part]));
      const [head, list, width] = small ? (['f2', parts.slice(0, F2_PARTS), 1] as const) : (['f3', parts, 2] as const);
      return head + list.map(([part]) => digits(face[part], width)).join('');
    },
    read(code) {
      if (typeof code !== 'string' || !/^f[23][0-9a-z]+$/.test(code)) return null;
      const width = code[1] === '2' ? 1 : 2;
      const count = (code.length - 2) / width;
      if (width === 1 ? count !== F2_PARTS : !Number.isInteger(count) || count < F2_PARTS || count > parts.length) return null;
      const face = { ...base };
      for (let i = 0; i < count; i++) {
        const [part, kinds] = parts[i];
        const n = parseInt(code.slice(2 + i * width, 2 + (i + 1) * width), 36);
        if (n >= kinds) return null;
        face[part] = n;
      }
      return face;
    },
  };
}

const CODEC = codec(PARTS, BASE);
export const faceId = (face: Face): string => CODEC.write(face);
/** 符号でない物は、文字列でなくても null（保存データを、そのまま渡してよい） */
export const faceOf = (code: unknown): Face | null => CODEC.read(code) as Face | null;

/** 番号の決まり（どの関数でも同じ）: 範囲の外は範囲に収め、数でなければ other にして、console.warn で知らせる */
export function whole(name: string, v: unknown, count: number, other = 0): number {
  const n = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : Number.NaN;
  const to = Number.isNaN(n) ? other : Math.min(count - 1, Math.max(0, Math.round(n)));
  if (to !== v) console.warn(`kirigao: ${name} must be a whole number from 0 to ${count - 1}, got ${typeof v === 'number' ? v : typeof v === 'string' ? JSON.stringify(v) : typeof v}`);
  return to;
}

export function fillFace(some: Partial<Face>): Face {
  if (typeof some !== 'object' || some === null || Array.isArray(some)) throw new TypeError(`kirigao: a face must be an object or a face code, got ${some}`);
  const face = { ...BASE };
  for (const key of Object.keys(some)) if (!Object.hasOwn(BASE, key)) console.warn(`kirigao: unknown part ${JSON.stringify(key)}`);
  for (const [part, count] of PARTS) {
    if (some[part] !== undefined) face[part] = whole(part, some[part], count, BASE[part]);
  }
  return face;
}
