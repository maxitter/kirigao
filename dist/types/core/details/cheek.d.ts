/**
 * 役割: ほっぺ（ほんのり・しっかり・よこなが・ななめ線・そばかす）の形。
 * 入出力: cheek(kind, blush, eyeY) → Shape[]（顔の上にそのまま描く。絶対座標）/ CHEEK_NAMES（並びは番号と同じ）
 */
import { type Shape } from '../geom.ts';
export declare const CHEEK_NAMES: readonly ['なし', 'ほんのり', 'しっかり', 'よこなが', 'ななめ線', 'そばかす', 'そばかすとほっぺ'];
export declare function cheek(kind: number, blush: string, eyeY: number): Shape[];
