/**
 * 役割: 髪かざりを「留めてよい面」を、形から測る（純粋な計算）。
 *   留めてよい面 = 肌・刈った面（髪におおわれていない頭の紙）から PIN_ROOM 以上はなれた所。髪の外（背景）へは、ふつうの髪の上ではみ出すかざり（リボンの羽・花びら）だけが、その深さの HANG 倍まで出てよい
 *   はみ出さないかざり（ヘアピン）と、頭に沿う低い髪（外のふちにかどがある）では、背景からも PIN_ROOM 以上はなす
 * 入出力: gridOf(list) → 枠の座標の格子に塗った1枚（list = [図形, 枠への行列] の並び。ふちの線をふくむ）
 *   pinFace(hair, head, dome?) → PinFace … 髪・頭の紙・うしろ髪の頭の面から、肌と背景の印 / pinOf(grid) → Pin … かざりの紙と、そのまわり
 *   pinRoom(pin, face) → PinRoom … いまの場所での寸法 / pinFits(room, cap) → その場所でよいか
 *   pinShift(pin, face, cap) → いちばん近い留め場所までのずらし [dx, dy]（枠の座標。いまの場所でよければ [0, 0]）| undefined（どこにも無い）
 */
import { type Shape } from '../geom.ts';
/** かざりのまわりに残す髪（枠の座標） */
export declare const PIN_ROOM = 1;
/** 足りない分がこれまでなら、いつもの場所のまま動かさない（枠の座標。格子の目と同じ） */
export declare const PIN_SLACK = 0.2;
/** 髪の外へはみ出してよい深さ: ふつうの髪の上でのはみ出しの、この倍まで */
export declare const HANG = 1.5;
export type Grid = Uint8Array;
type Placed = readonly [readonly Shape[], readonly number[]];
export declare function gridOf(list: readonly Placed[]): Grid;
/** 留める相手: 髪（hair）と、髪でない所の2つの印（skin = 肌・刈った面 / open = 背景） */
export interface PinFace {
    skin: Grid;
    open: Grid;
}
export declare const pinFace: (hair: Grid, head: Grid, dome?: Grid) => PinFace;
/** かざりの紙がある目と、そのまわり（1 より遠い所は見ない）の目 */
export interface Pin {
    cells: number[];
    /** そのうち、紙のふちの目 */
    rim: number[];
    /** [目, かざりの紙からの距離]（枠の座標。紙の上は 0） */
    around: [number, number][];
}
export declare const pinOf: (grid: Grid) => Pin;
export interface PinRoom {
    /** 肌・刈った面までの間（PIN_ROOM まで） */
    skin: number;
    /** 背景までの間（PIN_ROOM まで。背景に出ていれば 0） */
    edge: number;
    /** 髪の外（背景）へ出た深さ */
    hang: number;
}
/** いまの場所での、かざりのまわりの寸法 */
export declare function pinRoom({ rim, around }: Pin, { skin, open }: PinFace): PinRoom;
/** その場所でよいか（cap = はみ出してよい深さ。0 なら、はみ出さない） */
export declare const pinFits: ({ skin, edge, hang }: PinRoom, cap: number, room?: number) => boolean;
/** いちばん近い留め場所までのずらし（枠の座標） */
export declare function pinShift(pin: Pin, face: PinFace, cap: number): [number, number] | undefined;
export {};
