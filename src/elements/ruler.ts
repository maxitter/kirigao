/**
 * 役割: 微調整のつまみ1本（7段階の目盛り。3 が標準で、その目盛りだけ大きい）。つまみは指に付いて動き、離すと近い目盛りへ吸い付く。
 *   縦に送る操作とは取り合わない（横へ 4px 動くまでは、つまみを動かさない。その場で離せば、押した目盛りへ動く）
 * 入出力: new Ruler(row, lang, { preview, pick, settle })
 *   el … 置く要素 / show(value) … 目盛りを合わせる（動かしている間は、つまみに触らない）
 *   cancel() … つかんでいたら放す（画面から外すとき。値は決めない）
 *   preview(part, v) … 動かしている途中 / settle() … 離した / pick(part, v) … 押した・矢印キー
 */
import { countOf, NEUTRAL, type FacePart } from '../core/code.ts';
import type { AdjustRow } from '../core/spec.ts';
import { tr, type Lang } from '../i18n.ts';
import { el, stepOf } from './dom.ts';
import { WORDS } from './words.ts';

export interface RulerEvents {
  preview: (part: FacePart, v: number) => void;
  pick: (part: FacePart, v: number) => void;
  settle: () => void;
}
/** つまみをつかんだとみなす距離 */
const GRAB = 28;

export class Ruler {
  el = el('div', 'ruler');
  groove: HTMLElement;
  thumb = el('i', 'knob');
  notches: HTMLElement[];
  row: AdjustRow;
  lang: Lang;
  on: RulerEvents;
  last: number;
  value = NEUTRAL;
  drag: { x: number; shift: number; moving: boolean } | null = null;

  constructor(row: AdjustRow, lang: Lang, on: RulerEvents) {
    this.row = row;
    this.lang = lang;
    this.on = on;
    this.last = countOf(row.part) - 1;
    const words = el('div', 'words', { 'aria-hidden': 'true' });
    for (const w of [row.lo, row.label, row.hi]) words.append(Object.assign(el('span'), { textContent: tr(w, lang) }));
    this.groove = el('div', 'groove', { role: 'slider', tabindex: '0', 'aria-label': tr(row.label, lang), 'aria-valuemin': '0', 'aria-valuemax': String(this.last) });
    this.notches = Array.from({ length: this.last + 1 }, (_, i) => el('i', i === NEUTRAL ? 'notch mid' : 'notch'));
    const track = el('div', 'track');
    this.notches.forEach((n, i) => (n.style.left = `${(i / this.last) * 100}%`));
    track.append(...this.notches, this.thumb);
    this.groove.append(track);
    this.el.append(words, this.groove);
    const g = this.groove;
    g.addEventListener('pointerdown', (e) => this.down(e));
    g.addEventListener('pointermove', (e) => this.move(e));
    g.addEventListener('pointerup', (e) => this.up(e, true));
    g.addEventListener('pointercancel', (e) => this.up(e, false));
    g.addEventListener('keydown', (e) => {
      // 右・上で大きく（つまみの決まり）
      const step = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : stepOf(e);
      if (step === 0) return;
      e.preventDefault();
      this.on.pick(row.part, Math.min(this.last, Math.max(0, this.value + step)));
    });
    this.show(NEUTRAL);
  }

  show(value: number) {
    this.value = value;
    if (!this.drag?.moving) this.put(value);
    const d = value - NEUTRAL;
    const { lo, hi } = this.row;
    this.groove.setAttribute('aria-valuenow', String(value));
    this.groove.setAttribute('aria-valuetext', d === 0 ? WORDS[this.lang].standard : `${tr(d < 0 ? lo : hi, this.lang)} ${Math.abs(d)}`);
  }

  /** つまみを置き、近くの目盛りをふくらませる（v は小数でもよい） */
  put(v: number) {
    this.thumb.style.transform = `translateX(${(v / this.last) * 100}%)`;
    this.notches.forEach((n, i) => {
      const near = Math.max(0, 1 - Math.abs(v - i) / 1.8);
      n.style.opacity = String(0.42 + near * 0.58);
      n.style.transform = `scale(${1 + near * (i === NEUTRAL ? 0.3 : 0.7)})`;
    });
  }

  /** 画面の x → 目盛り（小数） */
  at(x: number): number {
    const r = this.groove.firstElementChild!.getBoundingClientRect();
    return Math.min(this.last, Math.max(0, ((x - r.left) / Math.max(1, r.width)) * this.last));
  }

  down(e: PointerEvent) {
    if (e.button !== 0) return;
    const r = this.groove.firstElementChild!.getBoundingClientRect();
    const away = r.left + (this.value / this.last) * r.width - e.clientX;
    this.drag = { x: e.clientX, shift: Math.abs(away) <= GRAB ? away : 0, moving: false };
    this.groove.setPointerCapture(e.pointerId);
    this.groove.classList.add('held');
  }

  move(e: PointerEvent) {
    const d = this.drag;
    if (!d) return;
    if (!d.moving && Math.abs(e.clientX - d.x) < 4) return;
    d.moving = true;
    this.groove.classList.add('moving');
    const v = this.at(e.clientX + d.shift);
    this.put(v);
    const near = Math.round(v);
    if (near === this.value) return;
    // 画面に描くのは次のコマなので、いまの目盛りはここで覚える（同じコマの中で戻しても、戻した所が残る）
    this.value = near;
    this.on.preview(this.row.part, near);
  }

  up(e: PointerEvent, tap: boolean) {
    if (!this.drag) return;
    if (tap) this.move(e);
    const { moving } = this.drag;
    this.cancel();
    if (moving) this.on.settle();
    else if (tap) this.on.pick(this.row.part, Math.round(this.at(e.clientX)));
  }

  cancel() {
    if (!this.drag) return;
    this.drag = null;
    this.groove.classList.remove('held', 'moving');
    this.put(this.value);
  }
}
