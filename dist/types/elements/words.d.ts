/**
 * 役割: エディタの操作の言葉（英語・日本語）と、使う言語の決め方。パーツや色の名前は ../i18n.ts。
 * 入出力: WORDS[lang] / langOf(attr) → 'ja' | 'en'（属性 → ページの lang → ブラウザの言語。ja のほかは en）
 */
import type { Lang } from '../i18n.ts';
declare const en: {
    editor: string;
    parts: string;
    face: string;
    undo: string;
    redo: string;
    random: string;
    close: string;
    custom: string;
    reset: string;
    standard: string;
};
export declare const WORDS: Record<Lang, typeof en>;
export declare const langOf: (attr: string | null) => Lang;
export {};
