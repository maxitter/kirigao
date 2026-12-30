/**
 * 役割: <kirigao-face> … 顔を1つ出す部品。
 * 入出力:
 *   属性: code（34文字の符号。省くと標準の顔）/ view（portrait | closeup | bust | viewBox）/ colors（JSON。例 '{"hair":"#ff5a5f"}'）/ grain（紙の質感の画像の URL）
 *     no-background（背景を敷かない）/ label（読み上げの名前。省くと飾りの絵）
 *     動き: blink（ときどきまばたき）/ look（カーソルの方を見る）/ bounce（顔や色が替わったら弾む）。画面の外・動きを減らす設定では、どれも休む
 *   プロパティ: code・face・colors・look・blink・bounce（書くと同じ名前の属性に入る）/ メソッド: pop() … その場で1回弾む
 *   パーツ: ::part(face) … 枠 / ::part(person) … 枠の中の人
 *   大きさは CSS の width（既定 120px）。縦は写す範囲の縦横比で決まる
 *   読めない code・view は、標準の顔・標準の範囲で描いて console.warn（例外にしない）
 */
import { bgColor, fromCode, toCode, toFace, type Face, type FaceColors } from '../index.ts';
import { GRAIN_TILE } from '../core/grain.ts';
import { FINE_FROM } from '../core/paper.ts';
import { viewBox } from '../core/view.ts';
import { Base, readColors, readFace, takeEarly, useSheet } from './base.ts';
import { FaceView } from './faceView.ts';
import { Gaze } from './gaze.ts';
import { faceMoved } from './link.ts';
import { squash } from './motion.ts';
import { offSight, onSight } from './sight.ts';

/** 弾んで細くなっても肩の切れ目が見えないように、背景を敷くときは、絵を枠の外まで描いて枠で切る */
const CSS_TEXT = `:host{display:inline-block;width:120px;vertical-align:middle}:host([hidden]){display:none}
.box{position:relative;forced-color-adjust:none;border-radius:inherit;print-color-adjust:exact;-webkit-print-color-adjust:exact}.box.sheet{overflow:hidden}
.person{transform-origin:50% 100%}svg{display:block;width:100%;height:auto}.sheet svg{overflow:visible}`;
const LOW = 0.84;
/** 大きく出すときだけ、影をこまかく描く */
const sizeOf = (width: number) => (width >= FINE_FROM ? 240 : 120);

/** 置かれたばかりの部品。まとめて大きさを読んでから、まとめて描く（1つずつ読んで描くと、そのたびに並べ直しが走る） */
let arrived: (() => () => void)[] = [];
function arrive(read: () => () => void) {
  if (!arrived.length)
    queueMicrotask(() => {
      const all = arrived;
      arrived = [];
      for (const draw of all.map((fn) => fn())) draw();
    });
  arrived.push(read);
}

/** The `<kirigao-face>` element: shows one face. Set its size with CSS `width`. */
export class KirigaoFace extends Base {
  static observedAttributes = ['id', 'code', 'view', 'blink', 'look', 'bounce', 'no-background', 'label', 'colors', 'grain'];

  #box: HTMLElement | undefined;
  #view: FaceView | undefined;
  #gaze: Gaze | undefined;
  #size = 120;
  #queued = false;
  /** 置かれて、まだ描いていない */
  #fresh = false;
  #seen = false;
  #hop = false;
  #changed = Number.NEGATIVE_INFINITY;
  #watch: ResizeObserver | undefined;

  /** The face. Accepts a code or a few parts as well; `null` for the default face. */
  get face(): Face {
    return fromCode(this.getAttribute('code')) ?? toFace({});
  }
  set face(v: Partial<Face> | string | null | undefined) {
    const face = typeof v === 'object' && v !== null ? readFace(v) : null;
    if (typeof v === 'string') this.setAttribute('code', v);
    else if (face) this.setAttribute('code', toCode(face));
    else this.removeAttribute('code');
  }

  /** The code of the face. */
  get code(): string {
    return toCode(this.face);
  }
  set code(v: string) {
    this.setAttribute('code', v);
  }

  /** Custom colors. Colors that are not valid are ignored with a warning. */
  get colors(): Partial<FaceColors> {
    return readColors(this.getAttribute('colors') ?? '');
  }
  set colors(v: Partial<FaceColors> | string | null | undefined) {
    this.setAttribute('colors', JSON.stringify(readColors(v ?? {})));
  }

  // React などは、同じ名前のプロパティがあれば、属性でなくそちらに真偽を書く
  /** Follow the pointer; look around slowly on touch screens. */
  get look(): boolean {
    return this.hasAttribute('look');
  }
  set look(on: boolean) {
    this.#flag('look', on);
  }
  /** Blink now and then. */
  get blink(): boolean {
    return this.hasAttribute('blink');
  }
  set blink(on: boolean) {
    this.#flag('blink', on);
  }
  /** Bounce when the face or its colors change. */
  get bounce(): boolean {
    return this.hasAttribute('bounce');
  }
  set bounce(on: boolean) {
    this.#flag('bounce', on);
  }
  /** '' は、属性だけを書いたのと同じ（オン） */
  #flag(name: string, on: unknown) {
    this.toggleAttribute(name, on === '' || !!on);
  }

  /** Bounces once. */
  pop() {
    if (this.#view && this.isConnected) squash(this.#view.box, LOW);
  }

  connectedCallback() {
    if (!this.#view) {
      const root = this.attachShadow({ mode: 'open' });
      const box = document.createElement('div');
      const person = document.createElement('div');
      box.className = 'box';
      box.part.add('face');
      person.className = 'person';
      person.part.add('person');
      box.append(person);
      useSheet(root, CSS_TEXT);
      root.append(box);
      this.#box = box;
      this.#view = new FaceView(person);
      this.#gaze = new Gaze(box, this.#view);
      takeEarly(this, ['code', 'face', 'colors', 'look', 'blink', 'bounce']);
    }
    faceMoved();
    this.#fresh = true;
    arrive(() => {
      const size = sizeOf(this.offsetWidth);
      return () => {
        // 描く前に外された・外してまた置かれた
        if (!this.isConnected || !this.#fresh) return;
        this.#fresh = false;
        this.#size = size;
        this.#move();
        this.#draw();
      };
    });
    // 大きさが替わって、影のこまかさが変わるときだけ描き直す（最初の表示より前に届く）
    this.#watch = new ResizeObserver(([entry]) => {
      const size = sizeOf(entry.contentRect.width);
      if (size === this.#size || this.#fresh) return;
      this.#size = size;
      this.#draw();
    });
    this.#watch.observe(this);
  }

  disconnectedCallback() {
    this.#watch?.disconnect();
    this.#view?.stop();
    this.#gaze?.stop();
    offSight(this, this.#sight);
    this.#seen = false;
    faceMoved();
  }

  #sight = (seen: boolean) => {
    this.#seen = seen;
  };

  attributeChangedCallback(name: string, before: string | null, after: string | null) {
    if (name === 'id') {
      if (this.isConnected) faceMoved();
      return;
    }
    if (!this.#view || !this.isConnected || this.#fresh || before === after) return;
    if (name === 'blink' || name === 'look' || name === 'bounce') {
      this.#move();
      return;
    }
    if (name === 'code' || name === 'colors') {
      // つまみを動かしている間のように続けて替わるときは、最初の1回だけ弾む
      const now = performance.now();
      this.#hop ||= now - this.#changed > 120;
      this.#changed = now;
    }
    if (this.#queued) return;
    this.#queued = true;
    queueMicrotask(() => {
      this.#queued = false;
      // 外されていたら、置き直したときに描く
      if (!this.isConnected) return;
      this.#draw();
      if (this.#hop && this.#seen && this.bounce) this.pop();
      this.#hop = false;
    });
  }

  /** 動きの属性に合わせて、始める・やめる */
  #move() {
    const { blink, look } = this;
    if (this.bounce) onSight(this, this.#sight);
    else offSight(this, this.#sight);
    this.#view!.layered(blink || look);
    this.#view!.blinking(blink);
    if (look) this.#gaze!.start();
    else this.#gaze!.stop();
  }

  #draw() {
    const code = this.getAttribute('code');
    if (code !== null && !fromCode(code)) console.warn(`kirigao: invalid face code ${JSON.stringify(code)}`);
    const asked = this.getAttribute('view') ?? 'portrait';
    const view = viewBox(asked) ?? viewBox('portrait')!;
    if (!viewBox(asked)) console.warn(`kirigao: invalid view ${JSON.stringify(asked)}`);
    const { face, colors } = this;
    const grain = this.getAttribute('grain') || undefined;
    const sheet = !this.hasAttribute('no-background');
    const { style, classList } = this.#box!;
    classList.toggle('sheet', sheet);
    style.background = sheet ? (colors.background ?? bgColor(face)) : '';
    if (sheet && grain) {
      style.background += ` url(${JSON.stringify(grain)}) 0 0/${(GRAIN_TILE / +view.split(' ')[2]) * 100}%`;
    }
    this.#view!.show(face, { view, size: this.#size, colors, grain, background: false, title: this.getAttribute('label') || undefined });
    this.#gaze!.turn();
  }
}
