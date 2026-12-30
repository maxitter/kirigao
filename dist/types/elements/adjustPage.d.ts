/**
 * 役割: 微調整のページ（つまみの列）。TilesPage と同じ形で、置いた・外した・大きさが変わったを受ける。
 * 入出力: new AdjustPage(page, lang, events) … el / show(look) / opened() / closed() / fit()
 */
import type { AdjustPage as AdjustData } from '../core/spec.ts';
import { type Lang } from '../i18n.ts';
import type { Look } from './history.ts';
import { Ruler, type RulerEvents } from './ruler.ts';
import { softThumb } from './softThumb.ts';
export declare class AdjustPage {
    el: HTMLDivElement;
    rulers: Ruler[];
    thumb: ReturnType<typeof softThumb>;
    constructor(page: AdjustData, lang: Lang, on: RulerEvents);
    show(look: Look): void;
    opened(): void;
    closed(): void;
    fit(): void;
}
