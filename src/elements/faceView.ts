/**
 * 役割: 顔1つを画面に置く。まばたき（目の紙だけを、とじた目の紙と入れ替える）もここで行う。
 * 入出力: new FaceView(box) … box の中に svg を置く
 *   show(face, options) … 描く（options は faceSvg と同じ。大きさは box に合わせる）
 *   layered(on) … 紙の層ごとに分けて描くか（動かすとき）/ layers … いま画面にある紙の層（<g data-layer>）
 *   blinking(on) … ときどきまばたきする。動きを減らす設定・画面の外・裏のタブでは休む / stop() … まばたきをやめて、目をあける
 */
import { setHtml } from './dom.ts';
import { faceSvg, type FaceSvgOptions } from '../index.ts';
import type { Face } from '../core/code.ts';
import { faceArt } from '../core/draw.ts';
import { artSvg } from '../core/svg.ts';
import { viewBox } from '../core/view.ts';
import { offPause, onPause, paused } from './pause.ts';
import { offSight, onSight } from './sight.ts';

const [GAP_MIN, GAP_MAX, CLOSED] = [2600, 5200, 110];
const EYES = '[data-layer="eyeR"],[data-layer="eyeL"]';

let made = 0;

export class FaceView {
  box: HTMLElement;
  face: Face | null = null;
  options: FaceSvgOptions = {};
  /** 層に分けて描くか。まばたきか、顔の向きのどちらかが使う間 */
  live = false;
  layers: SVGGElement[] = [];
  awake = false;
  /** 切り抜きの名前。とじた目を同じ名前で描くと、画面にある切り抜きと質感をそのまま使える */
  id = `kv${(made++).toString(36)}-`;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** とじている間の [とじた目, あいた目] */
  lids: [Element, Element][] = [];

  constructor(box: HTMLElement) {
    this.box = box;
  }

  show(face: Face, options: FaceSvgOptions) {
    this.face = face;
    this.options = { ...options, fluid: true };
    this.lids = [];
    setHtml(this.box, faceSvg(face, { ...this.options, id: this.id, layers: this.live }));
    this.layers = this.live ? [...this.box.querySelectorAll<SVGGElement>('[data-layer]')] : [];
  }

  layered(on: boolean) {
    if (this.live === on) return;
    this.live = on;
    if (this.face) this.show(this.face, this.options);
  }

  blinking(on: boolean) {
    if (on === this.awake) return;
    this.awake = on;
    if (on) {
      this.layered(true);
      onSight(this.box, this.sight);
      onPause(this.wait);
    } else {
      offSight(this.box, this.sight);
      offPause(this.wait);
      this.seen = false;
      this.rest();
    }
  }

  stop() {
    this.blinking(false);
  }

  /** 見えている間だけ、次のまばたきを待つ */
  seen = false;
  sight = (seen: boolean) => {
    this.seen = seen;
    this.wait();
  };

  rest() {
    clearTimeout(this.timer);
    this.open();
  }

  /** 次のまばたきを待つ。見えていない・休む間は、タイマーも置かない */
  wait = () => {
    this.rest();
    if (!this.seen || paused()) return;
    this.timer = setTimeout(() => {
      this.close();
      this.timer = setTimeout(this.wait, CLOSED);
    }, GAP_MIN + Math.random() * (GAP_MAX - GAP_MIN));
  };

  close() {
    const { box, face, options } = this;
    if (!face) return;
    // とじた目の紙だけを描く
    const art = faceArt(face, { blink: true, colors: options.colors });
    const shut = document.createElement('template');
    setHtml(shut, artSvg({ ...art, groups: art.groups.filter((g) => g.key === 'eyeR' || g.key === 'eyeL') }, { size: options.size, view: viewBox(options.view ?? 'portrait')!, grain: options.grain, id: this.id, layers: true }));
    const closed = shut.content.querySelectorAll(EYES);
    const eyes = box.querySelectorAll(EYES);
    if (closed.length !== eyes.length) return;
    this.lids = [...eyes].map((eye, i) => [closed[i], eye]);
    for (const [lid, eye] of this.lids) {
      const turned = eye.getAttribute('transform');
      if (turned) lid.setAttribute('transform', turned);
      eye.replaceWith(lid);
    }
  }

  open() {
    for (const [lid, eye] of this.lids) lid.replaceWith(eye);
    this.lids = [];
  }
}
