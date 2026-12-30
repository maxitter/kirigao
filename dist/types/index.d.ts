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
import { type Face } from './core/code.ts';
import { type FaceArt } from './core/draw.ts';
import { type FaceColors } from './core/palette.ts';
import { type Palette, type PaletteName } from './core/palettes.ts';
import { randomFace, randomFaces } from './core/random.ts';
import { type ViewName } from './core/view.ts';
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
import { type Lang } from './i18n.ts';
export { partName, type Lang } from './i18n.ts';
export type { RandomFacesOptions } from './core/random.ts';
export { randomFace, randomFaces };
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
export declare function toFace(input: FaceInput): Face;
/** The code to save for a face (34 characters). Throws a `TypeError` if a code is passed and is not valid. */
export declare const toCode: (input: FaceInput) => string;
/** The shapes and colors of each layer, for your own renderer. The result is a copy, yours to change. */
export declare const faceArt: (input: FaceInput, options?: Pick<FaceSvgOptions, 'blink' | 'colors'>) => FaceArt;
/** Reads a saved code. Returns `null` for anything that is not a valid code, whatever its type, and never throws. */
export declare const fromCode: (code: unknown) => Face | null;
/** Draws a face as an SVG string. Throws a `TypeError` if a code or an option is not valid. */
export declare function faceSvg(input: FaceInput, { size, view, colors, background, blink, grain, fluid, title, layers, id }?: FaceSvgOptions): string;
/** Describes a face in words, for alternative text. */
export declare const describeFace: (input: FaceInput, lang?: Lang) => string;
/** Picks matching colors for a face from one palette. Pass the result to `faceSvg` as `colors`. */
export declare const paletteColors: (input: FaceInput, palette: Palette | PaletteName) => FaceColors;
/** Draws a face as a data URL, for `<img src>` or CSS `url()`. A `grain` must be a data URL here: see `inlineImage`. */
export declare function faceDataUrl(input: FaceInput, options?: FaceSvgOptions): string;
