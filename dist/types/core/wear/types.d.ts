/**
 * 役割: 服の型（作った服の紙の組・首まわりの名前）。
 * 入出力: 型 Wear・Neckline
 */
import { NECKLINES } from '../base.ts';
import type { Shape } from '../geom.ts';
export type Neckline = keyof typeof NECKLINES;
export interface Wear {
    body: string;
    neckline: Neckline;
    /** 体を下げた量（枠の座標。図形はもう下げてある。肩の紙と首を同じだけ下げるために返す） */
    drop: number;
    /** 首を包む服（タートル・立ちえり・マフラー）か。服を作る関数（wearNeckWrap.ts）が自分で名のる。包む服は、えりがあごの下まで上がってよい（点検 V10 が読む） */
    wrap: boolean;
    behind: Shape[];
    under: Shape[];
    on: Shape[];
    front: Shape[];
}
