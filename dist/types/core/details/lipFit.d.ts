/**
 * 役割: 口ひげが口・あごに収まるための寸法（届く範囲・口の中心の下の限り・口ひげを上げる量）。draw.ts の layout が使う。
 * 入出力: lipReach(kind) → 口ひげの届く範囲（Reach）/ lipFloor(shape, kind) → 口の中心を置ける、いちばん下の高さ / lipLift(kind, mouthKind, mouthS) → 口ひげを上げる量
 */
import { type Reach } from '../fit.ts';
export declare function lipReach(kind: number): Reach;
export declare function lipFloor(shape: number, kind: number): number;
export declare function lipLift(kind: number, mouthKind: number, mouthS: number): number;
