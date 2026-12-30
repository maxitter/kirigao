/**
 * 役割: 微調整のつまみ1本（7段階の目盛り。3 が標準で、その目盛りだけ大きい）。つまみは指に付いて動き、離すと近い目盛りへ吸い付く。
 *   縦に送る操作とは取り合わない（横へ 4px 動くまでは、つまみを動かさない。その場で離せば、押した目盛りへ動く）
 * 入出力: new Ruler(row, lang, { preview, pick, settle })
 *   el … 置く要素 / show(value) … 目盛りを合わせる（動かしている間は、つまみに触らない）
 *   cancel() … つかんでいたら放す（画面から外すとき。値は決めない）
 *   preview(part, v) … 動かしている途中 / settle() … 離した / pick(part, v) … 押した・矢印キー
 */
import { type FacePart } from '../core/code.ts';
import type { AdjustRow } from '../core/spec.ts';
import { type Lang } from '../i18n.ts';
export interface RulerEvents {
    preview: (part: FacePart, v: number) => void;
    pick: (part: FacePart, v: number) => void;
    settle: () => void;
}
export declare class Ruler {
    el: HTMLDivElement;
    groove: HTMLElement;
    thumb: HTMLElement;
    notches: HTMLElement[];
    row: AdjustRow;
    lang: Lang;
    on: RulerEvents;
    last: number;
    value: number;
    drag: {
        x: number;
        shift: number;
        moving: boolean;
    } | null;
    constructor(row: AdjustRow, lang: Lang, on: RulerEvents);
    show(value: number): void;
    /** つまみを置き、近くの目盛りをふくらませる（v は小数でもよい） */
    put(v: number): void;
    /** 画面の x → 目盛り（小数） */
    at(x: number): number;
    down(e: PointerEvent): void;
    move(e: PointerEvent): void;
    up(e: PointerEvent, tap: boolean): void;
    cancel(): void;
}
