/**
 * 役割: 微調整のページ（つまみの列）。TilesPage と同じ形で、置いた・外した・大きさが変わったを受ける。
 * 入出力: new AdjustPage(page, lang, events) … el / show(look) / opened() / closed() / fit()
 */
import type { AdjustPage as AdjustData } from '../core/spec.ts';
import { tr, type Lang } from '../i18n.ts';
import { el } from './dom.ts';
import type { Look } from './history.ts';
import { Ruler, type RulerEvents } from './ruler.ts';
import { softThumb } from './softThumb.ts';

export class AdjustPage {
  el = el('div', 'page');
  rulers: Ruler[];
  thumb: ReturnType<typeof softThumb>;

  constructor(page: AdjustData, lang: Lang, on: RulerEvents) {
    this.rulers = page.rows.map((row) => new Ruler(row, lang, on));
    const list = el('div', 'rulers', { role: 'group', 'aria-label': tr(page.title, lang) });
    list.append(...this.rulers.map((r) => r.el));
    const scroller = el('div', 'scroll');
    scroller.append(list);
    this.thumb = softThumb(scroller);
    this.el.append(scroller, this.thumb.el);
  }

  show(look: Look) {
    for (const r of this.rulers) r.show(look.face[r.row.part]);
  }

  opened() {
    this.thumb.sync();
  }

  closed() {
    for (const r of this.rulers) r.cancel();
    this.thumb.stop();
  }

  fit() {
    this.thumb.sync();
  }
}
