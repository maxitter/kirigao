import type { Tuck } from '../hatFringe.ts';
import { type WornFront } from './wornData.ts';
/**
 * 見せるなら、これだけ見せる（枠の座標での、見える高さの平均）。これより短いと、ふち飾り・切れ残りに見える。
 *   点検（audit/hatRules.ts の決まり A）の 5 に、線の太さと画素の差のゆとり 0.3 を足した
 */
export declare const SHOW_TALL = 5.3;
export declare const FLOW_TALL = 4.5;
/** 見えるはばの下限（おでこの割合。せまいと、片がわだけの黒いかたまり・つめに見える）/ いちばん大きいかたまりの割合の下限 / まん中の高さの下限 */
export declare const SHOW_WIDE = 0.45;
export declare const SHOW_SHARE = 0.9;
export declare const SHOW_MID = 3.5;
export declare const SHOW_XS: readonly number[];
export declare const DROP_STEP = 0.5;
export declare const DROP_MAX = 1.5;
/** かぶり物の下に見える前髪 */
export interface Seen {
    /** いちばん大きいかたまりの、高さの平均・はば（おでこの割合）・見える髪の中での割合 */
    tall: number;
    wide: number;
    share: number;
    /** おでこのまん中の、高さの平均 */
    mid: number;
}
/** ふちから下に見える髪（前髪を drop だけ下げた時） */
export declare function seenOf(hem: readonly number[], line: readonly number[], drop?: number): Seen;
export declare const shows: ({ worn, open }: WornFront, { tall, wide, share, mid }: Seen) => boolean;
/** 見せるために下げる量。上限まで下げても足りなければ undefined（しまう） */
export declare function dropFor(card: WornFront, hem: readonly number[], line: readonly number[]): number | undefined;
export interface TuckOf {
    (hat: number, front: number): Tuck | undefined;
    /** かぶり物の下のふちの線（SHOW_XS での枠の高さ） */
    hemLine(hat: number): readonly number[];
    /** 前髪（帽子の下専用の形があれば、それ）の下のふちの線（SHOW_XS での枠の高さ） */
    frontLine(front: number): readonly number[];
}
export declare function tucksIn(m: readonly number[]): TuckOf;
