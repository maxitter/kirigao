/**
 * 役割: 札の列（カテゴリの絵の列・ページの札の列で共通）。選んだ所の面が、隣へすべる。
 * 入出力: new Tabs(className, label, items: { label, html, whole? }[], onSelect)
 *   whole … ほかの札の分をまとめて決める札。並列に見えないように、別の帯に分け、間に縦の線を入れる（例: かみの セット｜まえがみ・うしろがみ）
 *   el … 置く要素 / select(i, still) … 選んだ所を替える（still: すべらせない）/ fit() … 大きさ・書体が変わったとき
 *   札が入りきらない幅・書体では、余白 → 字間の順に詰める（CSS の .snug・.tight）。それでも入らなければ、横に送る
 *   矢印キー・Home・End で動き、動いた所がそのまま選ばれる（onSelect）
 */
import { button, center, el, rove, stepOf, wheelSideways } from './dom.ts';
import { calm } from './motion.ts';

export class Tabs {
  el: HTMLElement;
  pill = el('i', 'pill');
  tabs: HTMLButtonElement[];
  at = -1;

  constructor(className: string, label: string, items: readonly { label: string; html: string; title?: string; whole?: boolean }[], onSelect: (i: number) => void) {
    this.el = el('div', className, { role: 'tablist', 'aria-label': label });
    this.tabs = items.map(({ label: name, html, title }, i) => {
      const tab = button('tab press', { role: 'tab', 'aria-label': name, ...(title ? { title } : {}) }, `<span>${html}</span>`);
      tab.addEventListener('click', () => onSelect(i));
      tab.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowUp' || e.key === 'ArrowDown' ? 0 : stepOf(e);
        if (step === 0) return;
        e.preventDefault();
        const to = Math.abs(step) === Infinity ? (step < 0 ? 0 : this.tabs.length - 1) : (i + step + this.tabs.length) % this.tabs.length;
        onSelect(to);
        this.tabs[to].focus({ preventScroll: true });
      });
      return tab;
    });
    const whole = this.tabs.filter((_, i) => items[i].whole);
    if (whole.length) {
      const tray = (tabs: HTMLElement[]) => {
        const box = el('div', 'tray', { role: 'presentation' });
        box.append(...tabs);
        return box;
      };
      this.el.classList.add('split');
      this.el.append(this.pill, tray(whole), el('i', 'rule', { 'aria-hidden': 'true' }), tray(this.tabs.filter((t) => !whole.includes(t))));
    } else this.el.append(this.pill, ...this.tabs);
    wheelSideways(this.el);
  }

  select(i: number, still = false) {
    this.at = i;
    this.tabs.forEach((t, n) => t.setAttribute('aria-selected', String(n === i)));
    rove(this.tabs, i);
    this.place(still);
  }

  fit() {
    const { el: row } = this;
    row.classList.remove('snug', 'tight');
    for (const how of ['snug', 'tight']) if (row.scrollWidth > row.clientWidth) row.classList.add(how);
    if (row.scrollWidth > row.clientWidth) row.classList.remove('tight');
    this.place(true);
  }

  place(still: boolean) {
    const tab = this.tabs[this.at];
    if (!tab || !tab.offsetWidth) return;
    this.pill.classList.toggle('still', still);
    this.pill.style.width = `${tab.offsetWidth}px`;
    this.pill.style.transform = `translateX(${tab.offsetLeft}px)`;
    center(this.el, tab, !still && !calm());
  }
}
