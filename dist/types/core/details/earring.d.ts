/**
 * 役割: 耳かざり（ピアス・リング・パール）の形。
 * 入出力: earring(kind, hx, hy) → Shape[]（右の耳のピアスの穴 (hx, hy)〔頭の座標。base.ts の lobe〕と、その左右反転の位置に描く）/ EARRING_NAMES（並びは番号と同じ）
 */
import { type Shape } from '../geom.ts';
export declare const EARRING_NAMES: readonly ['なし', '金のピアス', '銀のピアス', '金のリング', '銀のリング', 'パール'];
/** (hx, hy) = ピアスの穴（右。頭の座標。base.ts の lobe が耳と輪郭から決める） */
export declare function earring(kind: number, hx: number, hy: number): Shape[];
