/**
 * 役割: 舞台。いまの顔を、カテゴリに合わせて寄せて見せる。変わったら小さく弾み、ときどきまばたきする。
 * 入出力: new Stage()
 *   el（part="stage"）・top（el の中で、ボタンなどを重ねる所）
 *   show(look, beat?) … 描く。beat: 'pop' 選んだ / 'tick' 途中の変化 / 'big' おまかせが決まった
 *   focus(focus) … 寄る所 / fit(width, height) … 大きさが変わったとき（すぐ合わせる）/ grain(url) / name(label) / live(on)
 */
import { faceTop } from '../core/extent.ts';
import { BGS } from '../core/palette.ts';
import { STAGE, VIEW_STAGE } from '../core/spec.ts';
import { GRAIN_TILE } from '../core/grain.ts';
import { aimAt, maxUnit, type Room } from './camera.ts';
import { el } from './dom.ts';
import { FaceView } from './faceView.ts';
import type { Look } from './history.ts';
import { squash } from './motion.ts';

export type Beat = 'pop' | 'tick' | 'big';
const SQUASH: Record<Beat, number> = { pop: 0.94, tick: 0.976, big: 0.86 };

export class Stage {
  el = el('div', 'stage', { part: 'stage' });
  camera = el('div', 'camera still', { role: 'img' });
  jelly = el('div', 'jelly');
  paper: string | undefined;
  view = new FaceView(this.jelly);
  room: Room = { width: 0, height: 0 };
  at: readonly [number, number, number] = [50, 50, 1];
  look: Look | null = null;
  unit = 1;

  constructor() {
    this.camera.append(this.jelly);
    this.jelly.style.transformOrigin = `50% ${((100 - STAGE.y) / STAGE.h) * 100}%`;
    this.camera.addEventListener('click', () => this.bounce('pop'));
    this.el.append(this.camera);
  }

  show(look: Look, beat?: Beat) {
    this.look = look;
    this.el.style.backgroundColor = look.colors.background ?? BGS[look.face.bg];
    this.view.show(look.face, { view: VIEW_STAGE, size: 300, colors: look.colors, background: false, grain: this.paper });
    this.move(false);
    if (beat) this.bounce(beat);
  }

  focus(at: readonly [number, number, number]) {
    this.at = at;
    this.move(false);
  }

  fit(width: number, height: number) {
    this.room = { width, height };
    this.unit = maxUnit(this.room);
    this.el.style.backgroundSize = `${GRAIN_TILE * this.unit}px`;
    this.camera.style.width = `${STAGE.w * this.unit}px`;
    this.camera.style.height = `${STAGE.h * this.unit}px`;
    this.move(true);
  }

  move(still: boolean) {
    if (!this.look || !this.room.width) return;
    const { unit, x, y } = aimAt(this.at, faceTop(this.look.face), this.room);
    this.camera.classList.toggle('still', still);
    this.camera.style.transform = `translate(${x + STAGE.x * unit}px,${y + STAGE.y * unit}px) scale(${unit / this.unit})`;
  }

  bounce(beat: Beat) {
    squash(this.jelly, SQUASH[beat]);
  }

  grain(url: string | null) {
    this.paper = url || undefined;
    this.el.style.backgroundImage = url ? `url(${JSON.stringify(url)})` : '';
    if (this.look) this.show(this.look);
  }

  name(label: string) {
    if (this.camera.ariaLabel !== label) this.camera.ariaLabel = label;
  }

  live(on: boolean) {
    this.view.blinking(on);
  }
}
