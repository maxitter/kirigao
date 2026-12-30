/**
 * 役割: タイルの上の1行。ページの札と「いまの色」の丸（押すと、この行がその場で色の列に替わる）。札が1つのカテゴリは、色を直接並べる。微調整のページでは、右に「もとにもどす」。
 *   札も色も無いカテゴリでは作らない（hasRow が false）
 * 入出力: new PageRow(category, lang, { page, reset, ...ColorEvents })
 *   el … 置く要素 / show(look, sub, still) … 顔と、いまのページに合わせる / opened() … 画面に置いた直後 / fit() … 大きさが変わったとき / close() → 色の列を閉じたら true
 *   page(sub) … 札を押した / reset(parts) … 微調整を標準へ
 */
import { type FacePart } from '../core/code.ts';
import type { Category } from '../core/spec.ts';
import { type Lang } from '../i18n.ts';
import { ColorRow, type ColorEvents } from './colorRow.ts';
import type { Look } from './history.ts';
import { Tabs } from './tabs.ts';
export declare const hasRow: (c: Category) => boolean;
export interface RowEvents extends ColorEvents {
    page: (sub: number) => void;
    reset: (parts: readonly FacePart[]) => void;
}
export declare class PageRow {
    el: HTMLDivElement;
    bar: HTMLDivElement;
    tabs: Tabs | null;
    colors: ColorRow | null;
    toggle: HTMLButtonElement | null;
    resetButton: HTMLButtonElement;
    open: boolean;
    category: Category;
    lang: Lang;
    constructor(category: Category, lang: Lang, on: RowEvents);
    setOpen(open: boolean): void;
    adjusted(): FacePart[];
    show(look: Look, sub: number, still: boolean): void;
    opened(): void;
    fit(): void;
    close(): void;
}
