/**
 * 役割: 選ぶページ。いまの顔に付けた絵のタイルを並べる。選んだ印は、タイルのうしろをすべる面（選んだ絵は少し小さくなって、面が見える）。
 * 入出力: new TilesPage(page, lang, onPick)
 *   el … 置く要素 / show(look, now) … 顔に合わせる。now: true は見えている所をその場で描く（開いたとき）。false は次のコマから少しずつ（顔が変わったとき。前の絵を見せたまま替える）
 *   opened() … 画面に置いた直後に呼ぶ（選んだ物が見える所から始める）/ closed() … 外したとき / fit() … 大きさが変わったとき
 *   warm(look, left) … 見えるはずの絵を先に作っておく（left() が残っている間だけ）。全部できていれば true
 *   onPick(page, i) … タイルを押した・矢印キーで動いた
 * 描く順: 見えている所 → 手の空いたときに残り。まだの所へ送ったら、その場で描く（空のタイルを見せない）
 */
import { BGS } from '../core/palette.ts';
import { tr, type Lang } from '../i18n.ts';
import { button, el, rove, setHtml, stepOf } from './dom.ts';
import type { Look } from './history.ts';
import { calm, whenIdle } from './motion.ts';
import { softThumb } from './softThumb.ts';
import { listOf, markAt, tileKey, tileSvg, type Picks, warmTile } from './tileArt.ts';

/** 1コマで描くのに使う時間（ミリ秒） */
const SLICE = 7;
const WARM_COUNT = 20;

export class TilesPage {
  el = el('div', 'page');
  scroller: HTMLElement;
  grid = el('div', 'grid');
  plate = el('div', 'plate');
  thumb: ReturnType<typeof softThumb>;
  tiles = new Map<number, HTMLButtonElement>();
  list: number[] = [];
  mark = -1;
  look: Look | null = null;
  frame = 0;
  cancelIdle = () => {};
  page: Picks;
  lang: Lang;
  onPick: (page: Picks, i: number) => void;

  constructor(page: Picks, lang: Lang, onPick: (page: Picks, i: number) => void) {
    this.page = page;
    this.lang = lang;
    this.onPick = onPick;
    this.scroller = el('div', 'scroll', { role: 'radiogroup', 'aria-label': tr(page.title, lang) });
    this.grid.append(this.plate);
    this.scroller.append(this.grid);
    this.thumb = softThumb(this.scroller);
    this.el.append(this.scroller, this.thumb.el);
    this.scroller.addEventListener('scroll', () => this.drawSeen(), { passive: true });
    this.grid.addEventListener('click', (e) => {
      const tile = (e.target as Element).closest<HTMLElement>('.tile');
      if (tile) this.onPick(this.page, Number(tile.dataset.i));
    });
    this.grid.addEventListener('keydown', (e) => this.key(e));
  }

  show(look: Look, now: boolean) {
    this.look = look;
    const list = listOf(this.page, look);
    const moved = list.length !== this.list.length || list.some((v, n) => v !== this.list[n]);
    if (moved) this.place(list);
    this.setMark(markAt(this.page, look), moved || now);
    cancelAnimationFrame(this.frame);
    this.cancelIdle();
    if (now || moved) this.drawSeen();
    if (this.el.isConnected) this.frame = requestAnimationFrame(() => this.drawMore());
  }

  opened() {
    const tile = this.tiles.get(this.mark);
    if (tile) this.scroller.scrollTop = tile.offsetTop + tile.offsetHeight + 8 <= this.scroller.clientHeight ? 0 : tile.offsetTop - (this.scroller.clientHeight - tile.offsetHeight) / 2;
    this.fit();
  }

  closed() {
    cancelAnimationFrame(this.frame);
    this.cancelIdle();
    this.thumb.stop();
  }

  fit() {
    this.movePlate(true);
    this.drawSeen();
    this.thumb.sync();
  }

  warm(look: Look, left: () => number): boolean {
    let drew = false;
    for (const i of listOf(this.page, look).slice(0, WARM_COUNT)) {
      // 時間が無くても、1回に1枚は進める（遅い端末で、同じ所をくり返さない）
      if (drew && left() < 4) return false;
      drew = warmTile(this.page, look, i) || drew;
    }
    return true;
  }

  focus() {
    this.tiles.get(this.mark)?.focus({ preventScroll: true });
  }

  /** タイルを並べ直す（同じ番号のタイルは使い回す） */
  place(list: number[]) {
    this.list = list;
    const held = (this.el.getRootNode() as ShadowRoot).activeElement as HTMLElement | null;
    const nodes = list.map((i) => {
      let tile = this.tiles.get(i);
      if (!tile) {
        const { page, lang } = this;
        const name = page.names[i];
        const label = name ? tr(name, lang, page.kind === 'tiles' ? page.part : undefined) : `${tr(page.title, lang)} ${i + 1}`;
        tile = button('tile press', { role: 'radio', 'data-i': String(i), 'aria-label': label, 'aria-checked': 'false', title: label }, '<span class="art"></span>');
        this.tiles.set(i, tile);
      }
      return tile;
    });
    this.grid.replaceChildren(this.plate, ...nodes);
    if (held?.classList.contains('tile') && held.isConnected) held.focus({ preventScroll: true });
    this.thumb.sync();
  }

  setMark(mark: number, still: boolean) {
    const had = this.mark;
    if (had !== mark) {
      this.tiles.get(had)?.setAttribute('aria-checked', 'false');
      this.mark = mark;
    }
    this.tiles.get(mark)?.setAttribute('aria-checked', 'true');
    rove(
      this.list.map((i) => this.tiles.get(i)!),
      this.list.indexOf(mark),
    );
    this.movePlate(still || had < 0);
    if (had !== mark && !still) this.reveal();
  }

  movePlate(still: boolean) {
    const tile = this.tiles.get(this.mark);
    const { plate } = this;
    plate.classList.toggle('off', !tile?.isConnected);
    if (!tile?.isConnected) return;
    plate.classList.toggle('still', still);
    plate.style.width = plate.style.height = `${tile.offsetWidth}px`;
    plate.style.transform = `translate(${tile.offsetLeft}px,${tile.offsetTop}px)`;
  }

  /** 選んだ物が隠れていたら、見える所まで送る */
  reveal() {
    const tile = this.tiles.get(this.mark);
    if (!tile?.isConnected) return;
    const { scrollTop, clientHeight } = this.scroller;
    const [top, bottom] = [tile.offsetTop - 12, tile.offsetTop + tile.offsetHeight + 12];
    const to = top < scrollTop ? top : bottom > scrollTop + clientHeight ? bottom - clientHeight : null;
    if (to !== null) this.scroller.scrollTo({ top: to, behavior: calm() ? 'instant' : 'smooth' });
  }

  draw(i: number): boolean {
    const tile = this.tiles.get(i)!;
    const key = tileKey(this.page, this.look!, i);
    if (tile.dataset.key === key) return false;
    tile.dataset.key = key;
    // 絵のうしろも背景の紙と同じ色に（角丸のふちに、面の色をにじませない）
    tile.style.setProperty('--paper', this.paperOf(i));
    setHtml(tile.firstElementChild!, tileSvg(this.page, this.look!, i, key));
    return true;
  }

  paperOf(i: number): string {
    const { face, colors } = this.look!;
    return this.page.kind === 'tiles' && this.page.part === 'bg' ? BGS[i] : (colors.background ?? BGS[face.bg]);
  }

  /** 見えている番号（前後に1行ぶん広く） */
  seen(): number[] {
    const first = this.tiles.get(this.list[0]);
    if (!first || !this.look) return [];
    const step = first.offsetHeight + 8;
    const columns = this.columns();
    const { scrollTop, clientHeight } = this.scroller;
    return this.list.slice(Math.max(0, Math.floor(scrollTop / step) - 1) * columns, Math.ceil((scrollTop + clientHeight) / step + 0.5) * columns);
  }

  drawSeen() {
    for (const i of this.seen()) if (!this.tiles.get(i)!.dataset.key) this.draw(i);
  }

  drawMore() {
    const end = performance.now() + SLICE;
    for (const i of this.seen()) {
      if (this.draw(i) && performance.now() > end) {
        this.frame = requestAnimationFrame(() => this.drawMore());
        return;
      }
    }
    this.rest();
  }

  rest() {
    this.cancelIdle = whenIdle((left) => {
      for (const i of this.list) {
        if (left() < 5) return this.rest();
        this.draw(i);
      }
    });
  }

  columns(): number {
    const [a, b] = [this.tiles.get(this.list[0]), this.grid];
    return a ? Math.max(1, Math.round((b.clientWidth + 8) / (a.offsetWidth + 8))) : 1;
  }

  key(e: KeyboardEvent) {
    const at = this.list.indexOf(Number((e.target as HTMLElement).dataset.i));
    const step = stepOf(e, this.columns());
    if (at < 0 || step === 0) return;
    e.preventDefault();
    const to = Math.abs(step) === Infinity ? (step < 0 ? 0 : this.list.length - 1) : at + step;
    const i = this.list[to];
    if (i === undefined || to === at) return;
    this.onPick(this.page, i);
    const tile = this.tiles.get(i);
    if (tile?.isConnected) {
      rove([...this.tiles.values()], [...this.tiles.keys()].indexOf(i));
      tile.focus({ preventScroll: true });
      this.reveal();
    }
  }
}
