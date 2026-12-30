/**
 * 役割: 型紙の約束 3 の決まり。服のうしろの布が、肩に下がる束の外に「細く」残るかを測る（純粋な関数）。うしろ髪・服・輪郭の番号は知らない。
 * 入出力: thinBeside(sheets, strands) → 片がわの、束の外に残る布の太さ（枠の座標。残った布に入る円の直径）。布の外のふちが、じかに背景に出ている所だけを見る。残らなければ 0
 *   sheetsOf(cloth, cover) → うしろの布と、布の手前の紙（首・肩・輪・頭）の升目 [右, 左] / strandsOf(strands, behind, area) → 布の手前に下がる髪と、布のうしろの髪（どちらも髪の座標）の升目 [右, 左]
 *   tucks(width) → その太さの布は、輪のうしろへしまうか（0 より太く、THIN より細い）
 *   HAIR_MOVE … 髪の座標 → 枠の座標（draw.ts の HAIR_T と同じ写し方。pattern-hood.test.mjs が見る）
 */
import type { Shape } from '../geom.ts';
import { type Area, type Move } from './strandGrid.ts';
/** 残りのはばがこれより細い布は、切れはしに見える */
export declare const THIN = 1.5;
export declare const tucks: (width: number) => boolean;
export declare const HAIR_MOVE: Move;
/** 片がわの半分の、布と手前の紙・髪の升目 */
export interface Sheets {
    area: Area;
    whole: Uint8Array;
    front: Uint8Array;
}
export interface Strands {
    hair: Uint8Array;
    back: Uint8Array;
}
export declare function sheetsOf(cloth: readonly Shape[], cover: readonly Shape[]): Sheets[];
export declare function strandsOf(strands: readonly Shape[], behind: readonly Shape[], area: Area): Strands[];
export declare function thinBeside({ area: { cols }, whole, front }: Sheets, { hair, back }: Strands): number;
