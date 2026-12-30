/**
 * 役割: 似顔絵を作る画面（舞台・戻す・やり直す・おまかせのボタン・操作面・読み上げへの知らせ）を1つの言語で組み立て、いまの顔に合わせる。顔は読むだけで、決めない。
 * 入出力: new EditorScreen({ lang, grain, cat }, history, on) … cat は、はじめに開くカテゴリの番号。history は読むだけ
 *   on: undo()・redo()・random() … ボタン / pick・preview・settle … 操作面から（panel.ts の events と同じ）
 *   el / stage・panel … 中の部品 / lang / sized … 大きさが決まり、中身を描いたか
 *   fit() … 大きさが決まった・変わった。最初の1回で中身を描く
 *   paint(beat?) … 決まっている顔を見せる / settled() … 舞台はもう合っているので、操作面だけ合わせる（どちらも、まだ描いていなければ sync() だけ）
 *   sync() … ボタンの使える・使えないと、舞台の読み上げの名前を合わせる / draft() … 途中の顔を次のコマで見せる / undraft() … そのコマをやめる
 *   spin() … おまかせのボタンを転がす / say() … どんな顔になったかを読み上げへ知らせる
 *   rest() … 描くのをやめる（次の fit() で、また最初から描く）/ stop() … 動いている物（次のコマ・まばたき・裏の仕事）をやめる
 */
import { CATEGORIES } from '../core/spec.ts';
import type { Lang } from '../i18n.ts';
import { describeFace } from '../index.ts';
import { button, el } from './dom.ts';
import type { History } from './history.ts';
import { icon } from './icons.ts';
import { Panel, type PanelEvents } from './panel.ts';
import { Stage, type Beat } from './stage.ts';
import { WORDS } from './words.ts';

type Tool = 'undo' | 'redo' | 'random';
export type EditorScreenEvents = Record<Tool, () => void> & Pick<PanelEvents, 'pick' | 'preview' | 'settle'>;

export class EditorScreen {
  el = el('div', 'frame');
  stage = new Stage();
  panel: Panel;
  lang: Lang;
  #history: Pick<History, 'now' | 'shown' | 'canUndo' | 'canRedo'>;
  #buttons: Record<Tool, HTMLButtonElement>;
  /** 読み上げへの知らせ（おまかせ・戻す・やり直すで、どんな顔になったか） */
  #news = el('div', 'news', { role: 'status' });
  /** 大きさが決まり、中身を描いたか（外している間は false。置き直すと、また fit() から始まる） */
  #sized = false;
  #frame = 0;

  constructor({ lang, grain, cat }: { lang: Lang; grain: string | null; cat: number }, history: Pick<History, 'now' | 'shown' | 'canUndo' | 'canRedo'>, on: EditorScreenEvents) {
    this.lang = lang;
    this.#history = history;
    const words = WORDS[lang];
    const tool = (name: Tool) => {
      const b = button('tool press', { 'aria-label': words[name], title: words[name] }, icon(name === 'random' ? 'dice' : name));
      b.addEventListener('click', on[name]);
      return b;
    };
    const { undo, redo, random } = (this.#buttons = { undo: tool('undo'), redo: tool('redo'), random: tool('random') });
    const back = el('div', 'tools back');
    back.append(undo, redo);
    const luck = el('div', 'tools luck');
    luck.append(random);
    this.stage.grain(grain);
    this.stage.el.append(back, luck);
    this.panel = new Panel(lang, { pick: on.pick, preview: on.preview, settle: on.settle, category: (c) => this.stage.focus(CATEGORIES[c].focus) });
    this.panel.cat = cat;
    const root = el('div', 'root', { role: 'group', 'aria-label': words.editor });
    root.append(this.stage.el, this.panel.el);
    this.el.append(root, this.#news);
  }

  get sized() {
    return this.#sized;
  }

  /** 最初の1回は、ブラウザが最初に画面へ出すより前に届く */
  fit() {
    const { clientWidth, clientHeight } = this.stage.el;
    if (!clientWidth || !clientHeight) return;
    this.stage.fit(clientWidth, clientHeight);
    if (this.#sized) return this.panel.fit();
    this.#sized = true;
    this.stage.focus(CATEGORIES[this.panel.cat].focus);
    this.stage.show(this.#history.shown);
    this.stage.fit(clientWidth, clientHeight);
    this.stage.live(true);
    this.panel.show(this.#history.shown, 'open');
    // 書体が後から届いたら、札の幅が変わるので合わせ直す
    if (document.fonts?.status === 'loading') document.fonts.ready.then(() => this.#sized && this.panel.fit());
    this.sync();
  }

  paint(beat?: Beat) {
    this.sync();
    if (!this.#sized) return;
    this.stage.show(this.#history.now, beat);
    this.panel.show(this.#history.now, 'done');
  }

  settled() {
    this.sync();
    if (this.#sized) this.panel.show(this.#history.now, 'done');
  }

  sync() {
    const { shown, canUndo, canRedo } = this.#history;
    this.stage.name(`${WORDS[this.lang].face}${this.lang === 'ja' ? '。' : '. '}${describeFace(shown.face, this.lang)}`);
    this.#buttons.undo.disabled = !canUndo;
    this.#buttons.redo.disabled = !canRedo;
  }

  draft() {
    this.undraft();
    this.#frame = requestAnimationFrame(() => {
      this.stage.show(this.#history.shown);
      this.panel.show(this.#history.shown, 'draft');
    });
  }

  undraft() {
    cancelAnimationFrame(this.#frame);
  }

  spin() {
    const { random } = this.#buttons;
    random.classList.remove('roll');
    void random.offsetWidth;
    random.classList.add('roll');
  }

  say() {
    this.#news.textContent = describeFace(this.#history.now.face, this.lang);
  }

  rest() {
    this.#sized = false;
  }

  stop() {
    this.undraft();
    this.stage.live(false);
    this.panel.stop();
  }
}
