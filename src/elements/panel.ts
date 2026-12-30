/**
 * 役割: 操作面。カテゴリの絵の列 → ページの札と色の行 → タイル（またはつまみ）。
 * 入出力: new Panel(lang, events)
 *   el（part="panel"）/ show(look, kind) … 顔に合わせる。kind: 'draft' 動かしている途中（つまみ・色だけ合わせる）/ 'done' 決まった / 'open' 初めて
 *   fit() … 大きさが変わったとき / stop() … 裏の仕事をやめる / cat … いまのカテゴリの番号
 *   events: { pick(next look を作る関数), preview(同), settle(), category(番号) }
 * 速さ: 開いたページは覚えておき、次から作り直さない。手の空いたときに、ほかのページの絵を先に作っておく
 */
import { NEUTRAL, type Face } from '../core/code.ts';
import { CATEGORIES } from '../core/spec.ts';
import { tr, type Lang } from '../i18n.ts';
import { AdjustPage } from './adjustPage.ts';
import { COLOR_OF } from './colorRow.ts';
import { el } from './dom.ts';
import type { Look } from './history.ts';
import { icon } from './icons.ts';
import { whenIdle } from './motion.ts';
import { hasRow, PageRow } from './pageRow.ts';
import { Tabs } from './tabs.ts';
import { pickAt } from './tileArt.ts';
import { TilesPage } from './tilesPage.ts';
import { WORDS } from './words.ts';

type Change = (look: Look) => Look;
export interface PanelEvents {
  pick: (change: Change) => void;
  preview: (change: Change) => void;
  settle: () => void;
  category: (cat: number) => void;
}

const withFace = (some: Partial<Face>): Change => (look) => ({ ...look, face: { ...look.face, ...some } });

export class Panel {
  el = el('div', 'panel', { part: 'panel' });
  body = el('div', 'body', { role: 'tabpanel' });
  rail: Tabs;
  cat = 0;
  subs = CATEGORIES.map(() => 0);
  rows = new Map<number, PageRow>();
  pages = new Map<string, TilesPage | AdjustPage>();
  look: Look | null = null;
  cancelWarm = () => {};
  lang: Lang;
  on: PanelEvents;

  constructor(lang: Lang, on: PanelEvents) {
    this.lang = lang;
    this.on = on;
    this.rail = new Tabs(
      'rail',
      WORDS[lang].parts,
      CATEGORIES.map((c) => ({ label: tr(c.label, lang), title: tr(c.label, lang), html: icon(c.icon) })),
      (cat) => this.go(cat, this.subs[cat]),
    );
    this.el.append(this.rail.el, this.body);
  }

  get page() {
    return this.pageAt(this.cat, this.subs[this.cat]);
  }

  pageAt(cat: number, sub: number): TilesPage | AdjustPage {
    const key = `${cat}.${sub}`;
    let page = this.pages.get(key);
    if (!page) {
      const { lang, on } = this;
      const data = CATEGORIES[cat].pages[sub];
      page =
        data.kind === 'adjust'
          ? new AdjustPage(data, lang, { preview: (part, v) => on.preview(withFace({ [part]: v })), pick: (part, v) => on.pick(withFace({ [part]: v })), settle: on.settle })
          : new TilesPage(data, lang, (picked, i) => on.pick((look) => pickAt(picked, look, i)));
      this.pages.set(key, page);
    }
    return page;
  }

  rowAt(cat: number): PageRow | null {
    if (!hasRow(CATEGORIES[cat])) return null;
    let row = this.rows.get(cat);
    if (!row) {
      const { on } = this;
      row = new PageRow(CATEGORIES[cat], this.lang, {
        page: (sub) => this.go(cat, sub),
        reset: (parts) => on.pick(withFace(Object.fromEntries(parts.map((p) => [p, NEUTRAL])))),
        settle: on.settle,
        pick: (swatch, i) =>
          on.pick(({ face, colors }) => {
            const { [COLOR_OF[swatch.part]!]: _, ...rest } = colors;
            return { face: { ...face, [swatch.part]: i }, colors: rest };
          }),
        free: (swatch, hex) => on.preview((look) => ({ ...look, colors: { ...look.colors, [COLOR_OF[swatch.part]!]: hex.toUpperCase() } })),
      });
      this.rows.set(cat, row);
    }
    return row;
  }

  /** カテゴリ・ページを開く */
  go(cat: number, sub: number) {
    if (!this.look || (cat === this.cat && sub === this.subs[cat])) return;
    this.on.settle();
    const side = cat === this.cat ? sub - this.subs[cat] : cat - this.cat;
    const same = cat === this.cat;
    this.page.closed();
    if (!same) this.rowAt(this.cat)?.close();
    this.cat = cat;
    this.subs[cat] = sub;
    this.open(side, same);
    this.on.category(cat);
  }

  open(side = 0, sameCategory = false) {
    const { cat, page, look } = this;
    const sub = this.subs[cat];
    const row = this.rowAt(cat);
    const first = !this.rail.el.isConnected || this.rail.at < 0;
    if (!sameCategory) {
      this.rail.select(cat, first);
      this.el.querySelector('.row')?.remove();
      if (row) this.body.before(row.el);
      this.el.classList.toggle('bare', !row);
    }
    row?.show(look!, sub, !sameCategory);
    if (!sameCategory) row?.opened();
    this.body.setAttribute('aria-label', tr(CATEGORIES[cat].pages[sub].title, this.lang));
    page.el.style.setProperty('--from', `${Math.sign(side) * 14}px`);
    page.el.classList.toggle('in', side !== 0);
    this.body.replaceChildren(page.el);
    page.show(look!, true);
    page.opened();
    this.warm();
  }

  show(look: Look, kind: 'draft' | 'done' | 'open') {
    this.look = look;
    if (kind === 'open') return this.open();
    this.rowAt(this.cat)?.show(look, this.subs[this.cat], false);
    if (kind === 'draft' && this.page instanceof TilesPage) return;
    this.page.show(look, false);
    if (kind === 'done') this.warm();
  }

  /** 次に開きそうなページから順に、絵を先に作っておく */
  warm() {
    this.cancelWarm();
    const next = CATEGORIES.flatMap((c, cat) => c.pages.map((_, sub) => ({ cat, sub, far: Math.abs(cat - this.cat) * 4 + sub }))).sort((a, b) => a.far - b.far);
    const work = () => {
      this.cancelWarm = whenIdle((left) => {
        while (next.length) {
          const page = this.pageAt(next[0].cat, next[0].sub);
          if (page instanceof TilesPage && !page.warm(this.look!, left)) return work();
          next.shift();
        }
      });
    };
    work();
  }

  fit() {
    this.rail.fit();
    this.rowAt(this.cat)?.fit();
    this.page.fit();
  }

  stop() {
    this.cancelWarm();
    this.page.closed();
  }
}
