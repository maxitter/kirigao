/**
 * 役割: 色の列。見本の色の丸と、最後に好きな色を選ぶ丸（ブラウザの色選び）。いまの色は少し大きく、中に印が付く。
 * 入出力: new ColorRow(swatch, lang, { pick, free, settle })
 *   el … 置く要素 / show(look) … いまの色に合わせる。色を付ける物が無い間（めがね なし など）は薄くして押せない
 *   opened() … 見えるようになったとき（いまの色をまん中へ）
 *   focus() … いまの色へフォーカスを移す
 *   pick(swatch, i) … 見本を押した / free(swatch, hex) … 好きな色を動かしている途中 / settle() … 色選びを閉じた
 *   COLOR_OF … 色のパーツ → colors のキー / currentColor(swatch, look) → いまの色
 */
import type { FacePart } from '../core/code.ts';
import { isLight, type FaceColors } from '../core/palette.ts';
import type { Swatch } from '../core/spec.ts';
import { tr, type Lang } from '../i18n.ts';
import { button, center, el, rove, stepOf, wheelSideways } from './dom.ts';
import type { Look } from './history.ts';
import { icon } from './icons.ts';
import { calm } from './motion.ts';
import { WORDS } from './words.ts';

export const COLOR_OF: Partial<Record<FacePart, keyof FaceColors>> = { skin: 'skin', hairColor: 'hair', hatColor: 'hat', wearColor: 'wear', glassesColor: 'glasses', bg: 'background' };

export const currentColor = ({ part, colors }: Swatch, look: Look): string => look.colors[COLOR_OF[part]!] ?? colors[look.face[part]];

export interface ColorEvents {
  pick: (swatch: Swatch, i: number) => void;
  free: (swatch: Swatch, hex: string) => void;
  settle: () => void;
}

const paint = (dot: HTMLElement, color: string) => {
  dot.style.setProperty('--c', color);
  dot.classList.toggle('light', isLight(color));
};

export class ColorRow {
  el: HTMLElement;
  dots: HTMLElement[];
  free: HTMLElement;
  input: HTMLInputElement;
  swatch: Swatch;

  constructor(swatch: Swatch, lang: Lang, on: ColorEvents) {
    this.swatch = swatch;
    const { part, names, colors, title } = swatch;
    this.el = el('div', 'colors', { role: 'radiogroup', 'aria-label': tr(title, lang) });
    this.dots = colors.map((c, i) => {
      const name = tr(names[i], lang, part);
      const dot = button('dot press', { role: 'radio', 'aria-label': name, title: name }, `<span>${icon('check')}</span>`);
      paint(dot, c);
      dot.addEventListener('click', () => on.pick(swatch, i));
      dot.addEventListener('keydown', (e) => {
        const step = stepOf(e);
        const to = Math.abs(step) === Infinity ? (step < 0 ? 0 : colors.length - 1) : i + step;
        if (step === 0) return;
        e.preventDefault();
        if (to === colors.length) this.input.focus();
        const next = this.dots[to];
        if (!next || to === i) return;
        on.pick(swatch, to);
        next.focus({ preventScroll: true });
      });
      return dot;
    });
    const name = WORDS[lang].custom;
    this.free = el('label', 'dot free press', { title: name }, `<span>${icon('check')}</span>`);
    this.input = el('input', '', { type: 'color', 'aria-label': name });
    this.free.append(this.input);
    this.input.addEventListener('input', (e) => {
      e.stopPropagation();
      on.free(swatch, this.input.value);
    });
    for (const type of ['change', 'blur'] as const) {
      this.input.addEventListener(type, (e) => {
        e.stopPropagation();
        on.settle();
      });
    }
    this.el.append(...this.dots, this.free);
    wheelSideways(this.el);
  }

  show(look: Look) {
    const { part, when } = this.swatch;
    const custom = look.colors[COLOR_OF[part]!];
    const on = custom ? -1 : look.face[part];
    const off = when ? !when(look.face) : false;
    this.el.classList.toggle('off', off);
    this.dots.forEach((dot, i) => {
      dot.setAttribute('aria-checked', String(i === on && !off));
      (dot as HTMLButtonElement).disabled = off;
    });
    rove(this.dots, on);
    this.input.disabled = off;
    this.free.classList.toggle('on', !!custom && !off);
    if (custom) paint(this.free, custom);
    const now = currentColor(this.swatch, look).toLowerCase();
    if (this.input.value !== now) this.input.value = now;
  }

  opened() {
    center(this.el, this.free.classList.contains('on') ? this.free : this.dots.find((d) => d.getAttribute('aria-checked') === 'true'), false);
  }

  focus() {
    (this.free.classList.contains('on') ? this.input : this.dots.find((d) => d.tabIndex === 0))?.focus({ preventScroll: true });
  }

  /** いまの色が隠れていたら、見える所へ */
  reveal() {
    const dot = this.dots.find((d) => d.getAttribute('aria-checked') === 'true');
    if (dot && (dot.offsetLeft < this.el.scrollLeft || dot.offsetLeft + dot.offsetWidth > this.el.scrollLeft + this.el.clientWidth)) center(this.el, dot, !calm());
  }
}
