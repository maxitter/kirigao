/**
 * 役割: しわ（ほうれい線・目じり・おでこ・目の下）の形。
 * 入出力: lines(kind, shade, L) → Shape[]（顔の上にそのまま描く。絶対座標。L = 目・鼻・口の位置）/ LINE_NAMES（並びは番号と同じ）
 */
import { type Shape } from '../geom.ts';
import type { Spots } from './spots.ts';
export declare const LINE_NAMES: readonly ['なし', 'ほうれい線', '目じり', 'おでこ', '目の下', 'ほうれい線と目じり'];
export declare function lines(kind: number, shade: string, L: Spots): Shape[];
