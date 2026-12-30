/**
 * kirigao: paper-cut portrait avatars as pure SVG. Works in browsers and in Node.js.
 *
 *   faceSvg(randomFace())                       a random face as an SVG string
 *   faceSvg({ front: 5, back: 7, glasses: 1 })  parts by number; the rest use the default
 *   toCode(face), fromCode(code)                save and load a face as a short code
 *
 * The web components are in `kirigao/elements`, and building blocks for your own editor in `kirigao/kit`.
 *
 * kirigao — 切り紙の似顔絵を SVG で作るライブラリの入口（画面の部品に依存しない。ブラウザでも Node.js でも動く）。
 *
 *   faceSvg(randomFace())                         … おまかせの顔の SVG
 *   faceSvg({ front: 5, back: 7, glasses: 1 })    … パーツを番号で選ぶ（省いた所は標準）
 *   toCode(face) / fromCode(code)                 … 34文字の符号で保存・受け渡し
 *
 * 顔の渡し方（FaceInput）は、Face・その一部・符号の3通り。ブラウザの部品は elements.ts（<kirigao-face>・<kirigao-editor>）。
 */
import { ADJUST_PARTS, faceId, faceOf, fillFace, type Face } from './core/code.ts';
import { faceArt as artOf, type FaceArt } from './core/draw.ts';
import { freeze } from './core/freeze.ts';
import { COLOR_KEYS, type FaceColors } from './core/palette.ts';
import { paletteColors as colorsOf, PALETTES, type Palette, type PaletteName } from './core/palettes.ts';
import { PARTS } from './core/parts.ts';
import { randomFace, randomFaces } from './core/random.ts';
import { artSvg } from './core/svg.ts';
import { viewBox, type ViewName } from './core/view.ts';

export type { Face, FacePart } from './core/code.ts';
export { ADJUST_PARTS, BASE, countOf, NEUTRAL } from './core/code.ts';
export type { FaceArt, Group } from './core/draw.ts';
export type { Shape } from './core/geom.ts';
export { COLOR_KEYS, type FaceColors } from './core/palette.ts';
export { PALETTES, type Palette, type PaletteName } from './core/palettes.ts';
export { inlineImage } from './core/image.ts';
export { PARTS } from './core/parts.ts';
export { PRESET_COUNT, presetFace } from './core/presets.ts';
export { bgColor } from './core/spec.ts';
import { describeFace as describe, type Lang } from './i18n.ts';
export { partName, type Lang } from './i18n.ts';
export type { RandomFacesOptions } from './core/random.ts';
export { randomFace, randomFaces };

[PARTS, ADJUST_PARTS, COLOR_KEYS, PALETTES].forEach(freeze);

/** A face code, a full `Face`, or only the parts you care about. */
export type FaceInput = Partial<Face> | string;

/** Named framings: `portrait` (square), `closeup` (for small icons) and `bust` (down to the chest). */
export { VIEWS, type ViewName } from './core/view.ts';

export interface FaceSvgOptions {
  /** Width in px (default 240). Below 150, shadows are simplified. */
  size?: number;
  /** A named framing, or an SVG `viewBox` such as `'0 0 100 100'`. Default `'portrait'`. */
  view?: ViewName | (string & {});
  /** Colors to use instead of the built-in ones, as `#rgb` or `#rrggbb`. Example: `{ hair: '#ff5a5f' }`. */
  colors?: Partial<FaceColors>;
  /** `false` for a transparent background. Default `true`. */
  background?: boolean;
  /** Draw the eyes closed. */
  blink?: boolean;
  /** URL of a seamless, square paper texture, such as the included `assets/paper-grain.png`. It is glued to each sheet of paper. */
  grain?: string;
  /** Leave out `width` and `height`, so the picture fills its container. */
  fluid?: boolean;
  /** Accessible name. Without it, the picture is decorative (`aria-hidden`). */
  title?: string;
  /** Wrap each paper layer in `<g data-layer="…">`, so that you can animate it. */
  layers?: boolean;
  /** Prefix for the IDs inside the SVG. Use a different one for each picture on a page. By default, each call gets its own; pass one when the server and the browser must produce the same string. The value of React's `useId()` works. */
  id?: string;
}

/** Completes a face. Missing parts use the default, and numbers out of range are clamped with a warning. Throws a `TypeError` if a code is not valid. */
export function toFace(input: FaceInput): Face {
  if (typeof input !== 'string') return fillFace(input);
  const face = faceOf(input);
  if (!face) throw new TypeError(`kirigao: invalid face code ${JSON.stringify(input)}`);
  return face;
}

/** The code to save for a face (34 characters). Throws a `TypeError` if a code is passed and is not valid. */
export const toCode = (input: FaceInput): string => faceId(toFace(input));

/** The shapes and colors of each layer, for your own renderer. The result is a copy, yours to change. */
export const faceArt = (input: FaceInput, options: Pick<FaceSvgOptions, 'blink' | 'colors'> = {}): FaceArt => structuredClone(artOf(toFace(input), options));
/** Reads a saved code. Returns `null` for anything that is not a valid code, whatever its type, and never throws. */
export const fromCode = (code: unknown): Face | null => faceOf(code);

/** 自動で付ける名前。読み込みごとに頭を変えて、サーバーで描いた絵や、別に読み込んだ kirigao と重ならないようにする */
let made = 0;
let space = '';
const autoId = () => `kg${(space ||= Math.random().toString(36).slice(2, 7))}${(made++).toString(36)}-`;

/** Draws a face as an SVG string. Throws a `TypeError` if a code or an option is not valid. */
export function faceSvg(input: FaceInput, { size = 240, view = 'portrait', colors, background, blink, grain, fluid, title, layers, id }: FaceSvgOptions = {}): string {
  if (!(size > 0 && Number.isFinite(size))) throw new TypeError(`kirigao: size must be a positive number, got ${size}`);
  // React の useId は、版によって :r1: や «r1» を返す
  const name = id?.replace(/[:\u00ab\u00bb]/g, (c) => `_${c.charCodeAt(0).toString(16)}_`);
  if (name !== undefined && !/^[A-Za-z_][\w-]*$/.test(name)) throw new TypeError(`kirigao: invalid id ${JSON.stringify(id)}`);
  const box = viewBox(view);
  if (!box) throw new TypeError(`kirigao: invalid view ${JSON.stringify(view)}`);
  return artSvg(artOf(toFace(input), { blink, colors }), { size, view: box, id: name ?? autoId(), grain, background, fluid, title, layers });
}

/** Describes a face in words, for alternative text. */
export const describeFace = (input: FaceInput, lang?: Lang): string => describe(toFace(input), lang);

/** Picks matching colors for a face from one palette. Pass the result to `faceSvg` as `colors`. */
export const paletteColors = (input: FaceInput, palette: Palette | PaletteName): FaceColors => colorsOf(toFace(input), palette);

/** Draws a face as a data URL, for `<img src>` or CSS `url()`. A `grain` must be a data URL here: see `inlineImage`. */
export function faceDataUrl(input: FaceInput, options?: FaceSvgOptions): string {
  if (options?.grain && !options.grain.startsWith('data:')) throw new TypeError('kirigao: an image cannot load the paper texture from a URL. Pass grain: await inlineImage(url)');
  return `data:image/svg+xml,${encodeURIComponent(faceSvg(input, { id: 'k', ...options })).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;
}
