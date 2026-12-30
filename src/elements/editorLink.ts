/**
 * 役割: <kirigao-editor for="…"> と似顔絵を、両方向でつなぐ。似顔絵が後から置かれた・外された・書きかえられたら合わせ、ここの顔を似顔絵へ書く。
 * 入出力: new EditorLink(el, first, on) … el は、属性 for と置き場所を読むだけ。first は、似顔絵が無いときの はじめの物
 *   on: shown() … いま見せている物 / own() … 顔・色が、ここで決めた物か（決めた物は、つながるときに残す）/ replace(look) … 似顔絵の物へ入れ替えてもらう
 *   open() … つなぎ始める（似顔絵が無ければ、少し待って console.warn）/ close() … やめる / renew() … for が替わったので、つなぎ直す
 *   give() … いま見せている物を似顔絵へ書く / base … はじめの物（標準の顔か、つないだ似顔絵がはじめに持っていた物）
 */
import { fromCode, toCode } from '../index.ts';
import { readColors } from './base.ts';
import { sameLook, type Look } from './history.ts';
import type { KirigaoFace } from './kirigaoFace.ts';
import { waitFace } from './link.ts';

export interface EditorLinkEvents {
  shown: () => Look;
  own: () => { face: boolean; colors: boolean };
  replace: (look: Look) => void;
}

export class EditorLink {
  /** はじめの物（#from は、それを持っていた似顔絵） */
  base: Look;
  #from: KirigaoFace | undefined;
  #el: HTMLElement;
  #on: EditorLinkEvents;
  /** つながっている似顔絵と、その書きかえの見張り・新しく置かれた知らせをやめる関数 */
  #link: KirigaoFace | null = null;
  #tie: MutationObserver | undefined;
  #unwait: (() => void) | undefined;

  constructor(node: HTMLElement, first: Look, on: EditorLinkEvents) {
    this.#el = node;
    this.base = first;
    this.#on = on;
  }

  open() {
    this.#unwait = waitFace(() => this.#follow());
    this.#follow();
    if (!this.#link) this.#missing();
  }

  close() {
    this.#unwait?.();
    this.#untie();
  }

  renew() {
    this.#untie();
    this.#from = undefined;
    this.#follow();
  }

  give() {
    // 同じ id の別の物が前に置かれたときは知らせが来ないので、書く前に確かめる
    if (this.#link && this.#link !== this.#target()) return this.#follow();
    const at = this.#link;
    if (!at) return;
    const { face, colors } = this.#on.shown();
    // 同じ物は書かない（サーバーで描いた HTML を引き継ぐ前に、属性を変えてしまわないように）
    if (at.getAttribute('code') !== toCode(face)) at.setAttribute('code', toCode(face));
    if (sameLook({ face, colors }, { face, colors: readColors(at.getAttribute('colors') ?? '') })) return;
    if (Object.keys(colors).length) at.setAttribute('colors', JSON.stringify(colors));
    else at.removeAttribute('colors');
  }

  /** for の顔 */
  #target(): KirigaoFace | null {
    const id = this.#el.getAttribute('for');
    const at = id ? (this.#el.getRootNode() as Document | ShadowRoot).getElementById?.(id) : null;
    return at?.localName === 'kirigao-face' ? (at as KirigaoFace) : null;
  }

  #untie() {
    this.#tie?.disconnect();
    this.#link = null;
  }

  /** 並べて置いた似顔絵は、このあとすぐ置かれることがあるので、少し待ってから知らせる */
  #missing() {
    const warn = () => {
      if (this.#el.isConnected && this.#el.hasAttribute('for') && !this.#link) console.warn(`kirigao: no <kirigao-face id=${JSON.stringify(this.#el.getAttribute('for'))}>`);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', warn, { once: true });
    else setTimeout(warn);
  }

  /** for の似顔絵とつながる（もうつながっているなら何もしない） */
  #follow() {
    const at = this.#target();
    if (at === this.#link) return;
    this.#untie();
    if (!at) return;
    this.#link = at;
    // 同じ似顔絵を置き直しただけなら、はじめの物は変えない（もう、ここで選んだ顔が書いてあるため）
    if (at !== this.#from) this.base = { face: fromCode(at.getAttribute('code')) ?? this.base.face, colors: readColors(at.getAttribute('colors') ?? '') };
    this.#from = at;
    const own = this.#on.own();
    this.#take(own.face, own.colors);
    this.give();
    // 似顔絵のほうが書きかえられたら、こちらも合わせる
    this.#tie = new MutationObserver(() => at === this.#target() ? this.#take(false, false, at.face) : this.#follow());
    this.#tie.observe(at, { attributeFilter: ['code', 'colors'] });
  }

  /** 似顔絵の顔・色を受け取る（keep の物は、自分のを残す。other … 符号が無い・読めないときの顔） */
  #take(keepFace: boolean, keepColors: boolean, other = this.#on.shown().face) {
    const at = this.#link!;
    const { face, colors } = this.#on.shown();
    this.#on.replace({ face: keepFace ? face : (fromCode(at.getAttribute('code')) ?? other), colors: keepColors ? colors : readColors(at.getAttribute('colors') ?? '') });
  }
}
