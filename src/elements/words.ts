/**
 * 役割: エディタの操作の言葉（英語・日本語）と、使う言語の決め方。パーツや色の名前は ../i18n.ts。
 * 入出力: WORDS[lang] / langOf(attr) → 'ja' | 'en'（属性 → ページの lang → ブラウザの言語。ja のほかは en）
 */
import type { Lang } from '../i18n.ts';

const en = {
  editor: 'Avatar editor',
  parts: 'Parts',
  face: 'Current face',
  undo: 'Undo',
  redo: 'Redo',
  random: 'Random',
  close: 'Close colors',
  custom: 'Custom color',
  reset: 'Reset',
  standard: 'Default',
};
const ja: typeof en = {
  editor: '似顔絵づくり',
  parts: 'パーツ',
  face: 'いまの顔',
  undo: '戻す',
  redo: 'やり直す',
  random: 'おまかせ',
  close: '色をとじる',
  custom: '好きな色',
  reset: 'もとにもどす',
  standard: '標準',
};
export const WORDS: Record<Lang, typeof en> = { en, ja };

export const langOf = (attr: string | null): Lang => (/^ja\b/i.test(attr || document.documentElement.lang || navigator.language || '') ? 'ja' : 'en');
