/**
 * 役割: 色の列。見本の色の丸と、最後に好きな色を選ぶ丸（ブラウザの色選び）。いまの色は少し大きく、中に印が付く。
 * 入出力: new ColorRow(swatch, lang, { pick, free, settle })
 *   el … 置く要素 / show(look) … いまの色に合わせる。色を付ける物が無い間（めがね なし など）は薄くして押せない
 *   opened() … 見えるようになったとき（いまの色をまん中へ）
 *   focus() … いまの色へフォーカスを移す
 *   pick(swatch, i) … 見本を押した / free(swatch, hex) … 好きな色を動かしている途中 / settle() … 色選びを閉じた
 *   COLOR_OF … 色のパーツ → colors のキー / currentColor(swatch, look) → いまの色
 */
import type { FacePart } from '../core/code.ts';
import { type FaceColors } from '../core/palette.ts';
import type { Swatch } from '../core/spec.ts';
import { type Lang } from '../i18n.ts';
import type { Look } from './history.ts';
export declare const COLOR_OF: Partial<Record<FacePart, keyof FaceColors>>;
export declare const currentColor: ({ part, colors }: Swatch, look: Look) => string;
export interface ColorEvents {
    pick: (swatch: Swatch, i: number) => void;
    free: (swatch: Swatch, hex: string) => void;
    settle: () => void;
}
export declare class ColorRow {
    el: HTMLElement;
    dots: HTMLElement[];
    free: HTMLElement;
    input: HTMLInputElement;
    swatch: Swatch;
    constructor(swatch: Swatch, lang: Lang, on: ColorEvents);
    show(look: Look): void;
    opened(): void;
    focus(): void;
    /** いまの色が隠れていたら、見える所へ */
    reveal(): void;
}
