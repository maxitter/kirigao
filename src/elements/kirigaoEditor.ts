/**
 * 役割: <kirigao-editor> … 似顔絵を作る画面。
 *   ここにあるのは、公開する属性・メソッドと、選んだ物を決めて知らせる流れ。中の仕事は editor*.ts … 画面 editorScreen / for の似顔絵 editorLink / フォームの値 editorForm / おまかせの間 editorRoll / 押す手ざわり editorPress
 * 入出力:
 *   属性: code / colors（JSON）/ lang（en | ja。省くとページの lang → ブラウザの言語）/ grain（舞台の顔に貼る紙の質感の画像の URL）/ theme（light | dark | auto）
 *     for（同じページの <kirigao-face> の id。その顔から始まり、作った顔がそのまま入る）/ name・disabled（フォームの部品として。name に符号、「name-colors」に好きな色の JSON が入る）
 *     for の似顔絵とは、両方向でそろう: ここで選ぶと似顔絵が替わり、似顔絵の code・colors を書きかえるとここも替わる。似顔絵が後から置かれても、置き直されてもつながる
 *     つながったときに どちらの顔を使うか: ここに code があるか、もう選んだ後なら、ここの顔。そうでなければ似顔絵の顔（色も同じ決まり）
 *   プロパティ: code・face・colors（読み書き。書いたときは履歴が空になり、イベントは出ない。いま見せている物と同じなら何もしない。途中の物があれば、先に決めて change を出す）/ canUndo・canRedo
 *   メソッド: random()・undo()・redo()・reset()（最初の顔へ。戻せる）・toSVG(options?)・toBlob({ size, type, ...options })（呼んだ時点の顔。質感は、省くと属性 grain の物。'' で付けない）
 *   イベント: change（決まるたびに1回）・input（つまみ・色を動かしている途中）。detail は { code, face, colors }
 *     random() は、顔はすぐ決まり、舞台でぱらぱら替わり終えたときに change が出る（途中で別の操作をしたら、その前に出る。フォームの「もどす」だけは、途中の物を捨てて出さない）
 *   フォームの「もどす」: 属性 code・colors の物へ（無ければ、つないだ似顔絵がはじめに持っていた物か、標準の顔）
 *   キー: Ctrl / ⌘ + Z で戻す・Shift を足すとやり直す（この部品の中にフォーカスがあるとき）
 */
import { faceSvg, presetFace, randomFace, toCode, type Face, type FaceColors, type FaceSvgOptions } from '../index.ts';
import { inlineImage } from '../core/image.ts';
import { Base, readColors, readFace, takeEarly, useSheet } from './base.ts';
import { fillForm, initialLook, readState } from './editorForm.ts';
import { EditorLink } from './editorLink.ts';
import { createPress } from './editorPress.ts';
import { createRoll } from './editorRoll.ts';
import { EditorScreen } from './editorScreen.ts';
import { createHistory, sameLook, type Look } from './history.ts';
import { calm } from './motion.ts';
import type { Beat } from './stage.ts';
import { EDITOR_CSS } from './style.ts';
import { svgBlob } from './toBlob.ts';
import { langOf } from './words.ts';

/** What `change` and `input` events carry in `detail`. */
export interface EditorDetail {
  code: string;
  face: Face;
  colors: Partial<FaceColors>;
}

export interface KirigaoEditorEventMap extends Omit<HTMLElementEventMap, 'change' | 'input'> {
  change: CustomEvent<EditorDetail>;
  input: CustomEvent<EditorDetail>;
}
/** e.detail に型を付ける */
export interface KirigaoEditor {
  addEventListener<K extends keyof KirigaoEditorEventMap>(type: K, listener: (this: KirigaoEditor, e: KirigaoEditorEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof KirigaoEditorEventMap>(type: K, listener: (this: KirigaoEditor, e: KirigaoEditorEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

/** The `<kirigao-editor>` element: the ready-made screen for making a face. */
export class KirigaoEditor extends Base {
  static observedAttributes = ['code', 'colors', 'lang', 'grain', 'theme', 'for', 'name'];
  static formAssociated = true;

  /** code を渡さないときの顔（かぶり物の無い見本。髪を選ぶと、すぐ見た目に出る） */
  #first: Look = { face: presetFace(6), colors: {} };
  #history = createHistory(this.#first);
  /** 顔・色が、ここで決めた物か（属性・プロパティで渡された、または選ばれた）。はじめの顔のままなら false */
  #own = { face: false, colors: false };
  #link = new EditorLink(this, this.#first, { shown: () => this.#history.shown, own: () => this.#own, replace: (look) => this.#replace(look) });
  #roll = createRoll();
  #press = createPress();
  #root: ShadowRoot | undefined;
  #form: ElementInternals | undefined;
  /** 画面（はじめて置かれたときに作る。それまでは無い） */
  #screen: EditorScreen | undefined;
  #watch: ResizeObserver | undefined;

  /** The code of the face. Setting it clears the history and fires no event. */
  get code(): string {
    return toCode(this.#history.shown.face);
  }
  set code(v: string) {
    this.face = v;
  }
  /** The face. Accepts a code or a few parts as well. */
  get face(): Face {
    return { ...this.#history.shown.face };
  }
  set face(v: Partial<Face> | string) {
    const face = readFace(v);
    if (!face) return;
    this.#own.face = true;
    this.#replace({ ...this.#history.shown, face });
  }
  /** Custom colors. Colors that are not valid are ignored with a warning. */
  get colors(): Partial<FaceColors> {
    return { ...this.#history.shown.colors };
  }
  set colors(v: Partial<FaceColors> | string | null | undefined) {
    this.#own.colors = true;
    this.#replace({ ...this.#history.shown, colors: readColors(v ?? {}) });
  }
  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    this.setAttribute('name', v);
  }
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(on: boolean) {
    this.toggleAttribute('disabled', !!on);
  }
  /** The form this editor belongs to. */
  get form(): HTMLFormElement | null {
    return this.#form?.form ?? null;
  }
  /** Whether there is something to undo. */
  get canUndo(): boolean {
    return this.#history.canUndo;
  }
  /** Whether there is something to redo. */
  get canRedo(): boolean {
    return this.#history.canRedo;
  }

  /** Shuffles to a random face. `change` fires when the shuffle ends. */
  random() {
    this.#finish();
    this.#history.commit({ face: randomFace(), colors: {} });
    // 顔はもう決まっている。演出の途中で送られても、いまの顔が届くように
    this.#fill();
    if (!this.#screen?.sized || calm()) return this.#landed();
    this.#screen.sync();
    this.#screen.spin();
    this.#roll.start(
      () => this.#screen!.stage.show({ face: randomFace(), colors: {} }, 'tick'),
      () => this.#land(),
    );
  }
  /** Goes back one choice and fires `change`. */
  undo() {
    this.#finish();
    if (!this.#history.undo()) return;
    this.#done('pop');
    this.#screen?.say();
  }
  /** Repeats a choice that was undone and fires `change`. */
  redo() {
    this.#finish();
    if (!this.#history.redo()) return;
    this.#done('pop');
    this.#screen?.say();
  }
  /** Back to the first face. It can be undone. */
  reset() {
    this.#finish();
    if (!this.#history.commit(this.#first)) return;
    this.#done('pop');
    this.#screen?.say();
  }

  /** The face as an SVG string, with the custom colors. */
  toSVG(options: FaceSvgOptions = {}): string {
    const { face, colors } = this.#history.shown;
    return faceSvg(face, { ...options, colors: { ...colors, ...options.colors } });
  }
  /** The face as an image file. `type` is `image/png`, `image/jpeg`, `image/webp` or `image/svg+xml`; `size` is the width in px (default 1024). */
  async toBlob({ type = 'image/png', size = 1024, ...options }: FaceSvgOptions & { type?: string } = {}): Promise<Blob> {
    // 待っている間に顔が替わっても、呼んだときの顔を書き出す
    const { face, colors } = this.#history.shown;
    const own = this.getAttribute('grain') ?? '';
    const from = options.grain ?? own;
    let grain: string | undefined;
    try {
      grain = from ? await inlineImage(from) : undefined;
    } catch (e) {
      // 自分で指定した画像が読めないときは知らせる。画面用の質感が読めないだけなら、付けずに書き出す
      if (options.grain) throw e;
      console.warn(`kirigao: exported without the paper texture (${own})`);
    }
    return svgBlob(faceSvg(face, { ...options, colors: { ...colors, ...options.colors }, size, grain, fluid: false }), type);
  }

  connectedCallback() {
    if (!this.#root) {
      this.#root = this.attachShadow({ mode: 'open' });
      useSheet(this.#root, EDITOR_CSS);
      this.#root.addEventListener('pointerdown', (e) => this.#press.down(e as PointerEvent));
      this.#root.addEventListener('keydown', (e) => this.#key(e as KeyboardEvent));
      takeEarly(this, ['code', 'face', 'colors', 'name', 'disabled']);
      if ('ElementInternals' in globalThis) this.#form = this.attachInternals();
    }
    this.#link.open();
    this.#fill();
    this.#build();
    this.#watch = new ResizeObserver(() => this.#screen!.fit());
    this.#observe();
  }

  disconnectedCallback() {
    this.#watch?.disconnect();
    this.#watch = undefined;
    this.#halt();
    this.#link.close();
  }

  attributeChangedCallback(name: string, _: string | null, v: string | null) {
    if (name === 'code' && v !== null) this.code = v;
    if (name === 'colors') this.colors = v;
    if (name === 'lang' && this.isConnected && this.#root) this.#build();
    if (name === 'grain') this.#screen?.stage.grain(v);
    if (name === 'for' && this.isConnected && this.#root) this.#link.renew();
    if (name === 'name') this.#fill();
  }

  #fill() {
    if (this.#form) fillForm(this.#form, this.getAttribute('name'), this.#history.shown);
  }
  formDisabledCallback(off: boolean) {
    this.inert = off;
  }
  formResetCallback() {
    // 途中の物は決めずに捨てる（標準の入力欄と同じく、change は出さない）
    this.#roll.stop();
    this.#screen?.undraft();
    this.#history.settle();
    const first = initialLook(this.getAttribute('code'), this.getAttribute('colors'), this.#link.base);
    this.#history.replace(first);
    this.#first = first;
    this.#screen?.paint();
    this.#fill();
    this.#link.give();
  }
  formStateRestoreCallback(state: unknown) {
    const look = readState(state);
    if (look) this.#replace(look);
  }

  /** 画面を作る（言語が替わったら作り直す） */
  #build() {
    const lang = langOf(this.getAttribute('lang'));
    if (lang === this.#screen?.lang) return;
    const cat = this.#screen?.panel.cat ?? 0;
    this.#halt();
    this.#screen = new EditorScreen({ lang, cat, grain: this.getAttribute('grain') }, this.#history, {
      undo: () => this.undo(),
      redo: () => this.redo(),
      random: () => this.random(),
      pick: (change) => {
        this.#finish();
        if (this.#history.commit(change(this.#history.now))) this.#done('pop');
        else this.#screen!.panel.show(this.#history.now, 'done');
      },
      preview: (change) => {
        this.#land();
        if (this.#history.preview(change(this.#history.shown))) this.#moving();
      },
      settle: () => this.#finish(),
    });
    this.#root!.replaceChildren(this.#screen.el);
    this.#watch?.disconnect();
    this.#observe();
  }

  #observe() {
    this.#watch?.observe(this.#screen!.stage.el);
    this.#watch?.observe(this.#screen!.panel.body);
  }

  /** 途中の物を決めて、動いている物（押している間の見張り・次のコマ・タイマー・裏の仕事）を全部やめる */
  #halt() {
    this.#screen?.rest();
    this.#finish();
    this.#press.release();
    this.#screen?.stop();
  }

  #replace(look: Look) {
    if (sameLook(look, this.#history.shown)) return;
    this.#finish();
    this.#history.replace(look);
    this.#first = look;
    this.#screen?.paint();
    this.#fill();
    this.#link.give();
  }

  #done(beat: Beat) {
    this.#screen?.paint(beat);
    this.#tell('change');
  }

  /** 途中の物（ぱらぱら・つまみ・色）を決める */
  #finish() {
    this.#land();
    if (this.#history.settle()) {
      this.#screen?.settled();
      this.#tell('change');
    }
  }

  /** ぱらぱらを終えて、決まった顔を見せる */
  #land() {
    if (this.#roll.stop()) this.#landed();
  }
  #landed() {
    this.#done('big');
    this.#screen?.say();
  }

  /** つまみ・色を動かしている途中 */
  #moving() {
    this.#screen!.sync();
    this.#tell('input');
    this.#screen!.draft();
  }

  #tell(type: 'change' | 'input') {
    const { face, colors } = this.#history.shown;
    this.#own = { face: true, colors: true };
    this.#fill();
    this.#link.give();
    const detail: EditorDetail = { code: toCode(face), face: { ...face }, colors: { ...colors } };
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  #key(e: KeyboardEvent) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.key.toLowerCase() !== 'z') return;
    e.preventDefault();
    if (e.shiftKey) this.redo();
    else this.undo();
  }
}
