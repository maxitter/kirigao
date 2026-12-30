import { type Lang } from '../i18n.ts';
import type { Look } from './history.ts';
import { softThumb } from './softThumb.ts';
import { type Picks } from './tileArt.ts';
export declare class TilesPage {
    el: HTMLDivElement;
    scroller: HTMLElement;
    grid: HTMLDivElement;
    plate: HTMLDivElement;
    thumb: ReturnType<typeof softThumb>;
    tiles: Map<number, HTMLButtonElement>;
    list: number[];
    mark: number;
    look: Look | null;
    frame: number;
    cancelIdle: () => void;
    page: Picks;
    lang: Lang;
    onPick: (page: Picks, i: number) => void;
    constructor(page: Picks, lang: Lang, onPick: (page: Picks, i: number) => void);
    show(look: Look, now: boolean): void;
    opened(): void;
    closed(): void;
    fit(): void;
    warm(look: Look, left: () => number): boolean;
    focus(): void;
    /** タイルを並べ直す（同じ番号のタイルは使い回す） */
    place(list: number[]): void;
    setMark(mark: number, still: boolean): void;
    movePlate(still: boolean): void;
    /** 選んだ物が隠れていたら、見える所まで送る */
    reveal(): void;
    draw(i: number): boolean;
    paperOf(i: number): string;
    /** 見えている番号（前後に1行ぶん広く） */
    seen(): number[];
    drawSeen(): void;
    drawMore(): void;
    rest(): void;
    columns(): number;
    key(e: KeyboardEvent): void;
}
