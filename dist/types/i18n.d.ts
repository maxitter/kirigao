/**
 * 役割: core/ の日本語のラベル（カテゴリ・ページ・つまみ・パーツの種類・色の名前）を、英語にする表。
 * 入出力:
 *   tr(ja, lang, part?) → その言語の名前（ja はそのまま。表に無い言葉もそのまま返す）
 *     part を渡すと、同じ日本語でもパーツによって英語が変わる物（にっこり など。EN_BY_PART）を訳し分ける
 *   partName(part, value, lang?) → パーツの種類・色の名前。微調整のパーツと、範囲の外の番号は空文字
 *   describeFace(face, lang?) → 顔のようすを短く言った文（画像の代わりの文・読み上げに使う）。例: brown hair (Bob), Round glasses, Shirt
 * パーツを足したら、ここに英語を1行足す（足し忘れ・余り・同じページの中の重なりは tests/i18n.test.mjs が見つける）
 */
import type { Face, FacePart } from './core/code.ts';
/** Languages for names and labels. */
export type Lang = 'en' | 'ja';
export declare const EN: Readonly<Record<string, string>>;
/** 同じ日本語でも、パーツによって英語が変わる物（ほかは EN） */
export declare const EN_BY_PART: Partial<Record<FacePart, Readonly<Record<string, string>>>>;
/** A label from `CATEGORIES` in another language. Pass `part` for the name of a kind. */
export declare function tr(ja: string, lang: Lang, part?: FacePart): string;
/** The name of a kind, such as `partName('glasses', 1)`. Empty for positions, sizes and numbers out of range. */
export declare function partName(part: FacePart, value: number, lang?: Lang): string;
export declare function describeFace(face: Face, lang?: Lang): string;
