import { type Shape } from '../geom.ts';
import { hat as hatShapes } from '../hats.ts';
import { type PinFace, type PinRoom } from './seatFace.ts';
import { type Placed } from './seatLine.ts';
export declare const hatPaper: (h: ReturnType<typeof hatShapes>, bare: boolean, low: boolean) => Shape[];
/** 置く相手の前髪（形が変わる条件ごと） */
export interface Hair {
    front: number;
    joined?: boolean;
    crown?: boolean;
    low?: boolean;
}
/** 前髪の紙: 土台・下敷き（同じ形を頭の大きさで敷いた紙）・毛先。刈った面は、髪に数えない */
export declare const papersOf: (h: Hair) => Placed[];
export declare const HEAD: Placed;
/** うしろ髪の、頭の上の面（どの髪型も、外のふちは前髪の TOP と同じ） */
export declare const DOME: Placed;
/** その前髪の、留める相手としての面（肌と背景の印） */
export declare const faceOf: (h: Hair) => PinFace;
/** かざりのまわりの寸法（dx・dy = 帽子の座標でのずらし）と、はみ出してよい深さ */
export declare const pinIn: (kind: number, h: Hair, bare?: boolean, [dx, dy]?: readonly [number, number]) => PinRoom & {
    cap: number;
};
/** ふちの下に見える髪の厚さがこれより細いと、線に見える（枠の座標） */
export declare const THIN = 2.1;
/** 王冠の下の角が、髪の上のふちに重なる深さ（枠の座標） */
export declare const CORNER = 2;
/** かぶり物の大きさ・高さの直し: まん中（x 50）を軸に k 倍・下へ drop（帽子の座標） */
interface Fit {
    k: number;
    drop: number;
}
/** ふちの下に見える髪の厚さ（xs ごと。枠の座標。生えぎわがふちにかくれていれば 0 より小さい） */
export declare const footSeen: (kind: number, h: Hair, bare?: boolean, fit?: Fit, xs?: readonly number[]) => number[];
/** まん中の生えぎわがふちの下に出ていて、しかも細い */
export declare const isLine: (seen: readonly number[]) => boolean;
/** 王冠の下の角が、髪の上のふちより下へ重なる深さ（左右の浅いほう。枠の座標） */
export declare const cornerIn: (h: Hair, bare?: boolean, fit?: Fit) => number;
export declare function seatOf(kind: number, front: number, joined: boolean, crown: boolean, low?: boolean, bare?: boolean): string | undefined;
export {};
