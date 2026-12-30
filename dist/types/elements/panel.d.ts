import { type Lang } from '../i18n.ts';
import { AdjustPage } from './adjustPage.ts';
import type { Look } from './history.ts';
import { PageRow } from './pageRow.ts';
import { Tabs } from './tabs.ts';
import { TilesPage } from './tilesPage.ts';
type Change = (look: Look) => Look;
export interface PanelEvents {
    pick: (change: Change) => void;
    preview: (change: Change) => void;
    settle: () => void;
    category: (cat: number) => void;
}
export declare class Panel {
    el: HTMLDivElement;
    body: HTMLDivElement;
    rail: Tabs;
    cat: number;
    subs: number[];
    rows: Map<number, PageRow>;
    pages: Map<string, AdjustPage | TilesPage>;
    look: Look | null;
    cancelWarm: () => void;
    lang: Lang;
    on: PanelEvents;
    constructor(lang: Lang, on: PanelEvents);
    get page(): AdjustPage | TilesPage;
    pageAt(cat: number, sub: number): TilesPage | AdjustPage;
    rowAt(cat: number): PageRow | null;
    /** カテゴリ・ページを開く */
    go(cat: number, sub: number): void;
    open(side?: number, sameCategory?: boolean): void;
    show(look: Look, kind: 'draft' | 'done' | 'open'): void;
    /** 次に開きそうなページから順に、絵を先に作っておく */
    warm(): void;
    fit(): void;
    stop(): void;
}
export {};
