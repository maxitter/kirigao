/**
 * 役割: タイルの上の1行。ページの札と「いまの色」の丸（押すと、この行がその場で色の列に替わる）。札が1つのカテゴリは、色を直接並べる。微調整のページでは、右に「もとにもどす」。
 *   札も色も無いカテゴリでは作らない（hasRow が false）
 * 入出力: new PageRow(category, lang, { page, reset, ...ColorEvents })
 *   el … 置く要素 / show(look, sub, still) … 顔と、いまのページに合わせる / opened() … 画面に置いた直後 / fit() … 大きさが変わったとき / close() → 色の列を閉じたら true
 *   page(sub) … 札を押した / reset(parts) … 微調整を標準へ
 */
import { NEUTRAL, type FacePart } from '../core/code.ts';
import type { Category } from '../core/spec.ts';
import { tr, type Lang } from '../i18n.ts';
import { ColorRow, currentColor, type ColorEvents } from './colorRow.ts';
import { button, el } from './dom.ts';
import type { Look } from './history.ts';
import { icon } from './icons.ts';
import { Tabs } from './tabs.ts';
import { WORDS } from './words.ts';

export const hasRow = (c: Category): boolean => c.pages.length > 1 || c.colors.length > 0;

export interface RowEvents extends ColorEvents {
  page: (sub: number) => void;
  reset: (parts: readonly FacePart[]) => void;
}

export class PageRow {
  el = el('div', 'row');
  bar = el('div', 'bar');
  tabs: Tabs | null = null;
  colors: ColorRow | null = null;
  toggle: HTMLButtonElement | null = null;
  resetButton: HTMLButtonElement;
  open = false;
  category: Category;
  lang: Lang;

  constructor(category: Category, lang: Lang, on: RowEvents) {
    this.category = category;
    this.lang = lang;
    const words = WORDS[lang];
    this.resetButton = button('reset press', { 'aria-label': words.reset, title: words.reset }, `<span>${words.reset}</span>${icon('reset')}`);
    this.resetButton.addEventListener('click', () => on.reset(this.adjusted()));
    const [swatch] = category.colors;
    if (category.pages.length > 1) {
      this.tabs = new Tabs(
        'tabs',
        tr(category.label, lang),
        category.pages.map((p) => ({ label: tr(p.title, lang), html: tr(p.title, lang), whole: p.kind === 'sets' })),
        on.page,
      );
      this.bar.append(this.tabs.el, el('div', 'gap'), this.resetButton);
      this.el.append(this.bar);
    }
    if (swatch) {
      this.colors = new ColorRow(swatch, lang, on);
      this.el.append(this.colors.el);
      if (this.tabs) {
        this.toggle = button('round press end', { 'aria-expanded': 'false' }, `<i></i>${icon('close')}`);
        this.toggle.addEventListener('click', (e) => {
          this.setOpen(!this.open);
          // キーボードで開いたら、いまの色へ（色の列は、ボタンより前に並んでいる）
          if (this.open && e.detail === 0) this.colors!.focus();
        });
        this.bar.style.paddingRight = '50px';
        this.colors.el.classList.add('beside');
        this.el.append(this.toggle);
        this.el.addEventListener('keydown', (e) => {
          if (e.key !== 'Escape' || !this.open) return;
          e.stopPropagation();
          this.setOpen(false);
          this.toggle!.focus();
        });
        this.setOpen(false);
      }
    }
  }

  setOpen(open: boolean) {
    this.open = open;
    if (!this.toggle) return;
    const name = open ? WORDS[this.lang].close : tr(this.category.colors[0].title, this.lang);
    this.toggle.setAttribute('aria-expanded', String(open));
    this.toggle.setAttribute('aria-label', name);
    this.toggle.title = name;
    this.bar.classList.toggle('away', open);
    this.colors!.el.classList.toggle('away', !open);
    if (open) this.colors!.opened();
  }

  adjusted(): FacePart[] {
    return this.category.pages.flatMap((p) => (p.kind === 'adjust' ? p.rows.map((r) => r.part) : []));
  }

  show(look: Look, sub: number, still: boolean) {
    if (this.tabs && this.tabs.at !== sub) this.tabs.select(sub, still);
    this.resetButton.hidden = this.category.pages[sub].kind !== 'adjust';
    this.resetButton.disabled = this.adjusted().every((p) => look.face[p] === NEUTRAL);
    const [swatch] = this.category.colors;
    if (!swatch || !this.colors) return;
    this.colors.show(look);
    if (this.toggle) {
      this.toggle.disabled = swatch.when ? !swatch.when(look.face) : false;
      this.toggle.style.setProperty('--c', currentColor(swatch, look));
      if (this.toggle.disabled && this.open) this.setOpen(false);
    }
  }

  opened() {
    this.fit();
    this.colors?.opened();
  }

  fit() {
    this.tabs?.fit();
  }

  close() {
    if (this.open && this.toggle) this.setOpen(false);
  }
}
