/**
 * 役割: 動きの決まり（ばねの緩急・動きを減らす設定・手の空いたときの仕事）。
 * 入出力:
 *   springCurve(stiffness, damping) → { ms, curve }（curve は CSS の linear(…)）/ POP・SLIDE・CAMERA・SNAP … 使うばね
 *   squash(el, low) … 弾む: 足元を支点に縦を low 倍まで縮めてから、ばねで戻す（弾んでいる途中なら、いまの形から続ける。動きを減らす設定では何もしない）
 *   ease(spring) → この環境で使える緩急の文字列（linear() が無い環境では近い曲線）/ calm() → 動きを減らす設定か
 *   whenIdle(fn) → 取り消す関数。fn(left) の left() は、この回で使ってよい残りのミリ秒
 */
export interface Spring {
    ms: number;
    curve: string;
}
export declare function springCurve(stiffness: number, damping: number): Spring;
/** 選んだとき・指を離したときの弾み */
export declare const POP: Spring;
/** 選んだ印がすべる */
export declare const SLIDE: Spring;
/** 舞台の寄り */
export declare const CAMERA: Spring;
/** つまみが目盛りへ吸い付く */
export declare const SNAP: Spring;
export declare const ease: (s: Spring) => string;
export declare const calm: () => boolean;
export declare function squash(el: HTMLElement, low: number): void;
export declare function whenIdle(fn: (left: () => number) => void): () => void;
