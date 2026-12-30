/**
 * 役割: 顔の向き。紙の層を、奥行きの分だけずらして、カーソルの方を見ているように見せる（手前の紙ほど大きく動き、うしろ髪は逆へ動く）。
 *   触る画面・カーソルが止まっている間は、見る先がゆっくり流れる。顔が何人いても、見張りとコマは1つを使い回す
 * 入出力: new Gaze(box, view) … box は顔の枠、view は中の FaceView（layers つきで描いてあること）
 *   start() / stop() … 見始める・正面へ戻してやめる / turn() … 描き直した後に、いまの向きへずらす
 *   動きを減らす設定・画面の外・裏のタブでは休む
 *   depth(層の名前) … その紙の奥行き（テストでも使う）
 */
import type { FaceView } from './faceView.ts';
import { offPause, onPause, paused } from './pause.ts';
import { offSight, onSight } from './sight.ts';

/** 紙の層の奥行き。この分だけ、見る先の方へずらす（マイナスは逆へ）。書いていない層（体・首）は動かない。
 *  1つの物の前とうしろ（王冠の hat と hatBehind）は、重なりの順が離れていても同じ奥行きにする（ちがうと、動いた時に2つに割れる） */
const DEPTH: readonly (readonly [RegExp, number])[] = [
  [/^(hairBehind|hairTail)/, -0.55], [/^(ears|earring)/, -0.1], [/^(hairOver|beardNeck)/, 0.3], [/^(head|hairShaved)/, 0.35],
  [/^hairF/, 0.55], [/^hat/, 0.6], [/^(cheek|mole|beard(Out|OutFlow|Flow)?$)/, 0.95], [/^(eye|brow|mouth|beardLip)/, 1.15], [/^(glasses|lens|bridge)/, 1.3], [/^nose/, 1.6],
];
const depthOf = new Map<string, number>();
export const depth = (layer: string): number => {
  let d = depthOf.get(layer);
  if (d === undefined) depthOf.set(layer, (d = DEPTH.find(([re]) => re.test(layer))?.[1] ?? 0));
  return d;
};

/** 奥行き1の紙が動く量（絵の単位。顔の枠が 100）と、1/60 秒で近づく割合 */
const [SWAY, EASE] = [3, 0.1];
/** 顔の幅の何倍離れると、向ききるか / 毎コマ動かす近さ（遠い顔は4コマに1回。コマが間に合わないほど大勢いるときは、もっと間をあける） */
const [REACH, NEAR] = [1.1, 1.7];
/** カーソルが止まってから、見る先が流れ始めるまで（ミリ秒） */
const REST = 2600;

const seen = new Set<Gaze>();
/** 見始めている顔の数（画面の外も数える）。0 になったら、カーソルの見張りも外す */
let users = 0;
/** 遠い顔を、何コマに1回動かすか */
let every = 4;
let raf = 0;
let turnNo = 0;
let last = 0;
const point = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY };

function frame(now: number) {
  raf = 0;
  if (!seen.size || paused()) return;
  const gap = now - last;
  const step = Math.min(4, gap / (1000 / 60) || 1);
  if (gap < 200) every = Math.min(32, Math.max(4, every * (gap > 24 ? 1.15 : 0.98)));
  last = now;
  if (now - point.at > REST) {
    const s = now / 1900;
    const k = 1 - 0.97 ** step;
    point.x += (innerWidth * (0.5 + 0.45 * Math.sin(s)) - point.x) * k;
    point.y += (innerHeight * (0.45 + 0.35 * Math.cos(s * 0.73)) - point.y) * k;
  }
  turnNo++;
  // 先に場所を全部読んでから、まとめてずらす（読み書きを混ぜると、そのたびに並べ直しが走る）
  const skip = Math.round(every);
  const list = [...seen].filter((g, i) => g.near || (i + turnNo) % skip === 0);
  for (const g of list) g.aim();
  for (const g of list) g.ease(now);
  raf = requestAnimationFrame(frame);
}

const move = (e: PointerEvent) => Object.assign(point, { x: e.clientX, y: e.clientY, at: performance.now() });

function wake() {
  // 同じ見張りは、何度足しても1つ
  if (seen.size && !paused()) addEventListener('pointermove', move, { passive: true });
  else removeEventListener('pointermove', move);
  if (paused()) {
    // 動きを減らす設定に替わったときに、横を向いたまま止まらないように、正面へ戻す
    cancelAnimationFrame(raf);
    raf = 0;
    if (!document.hidden) for (const g of seen) g.front();
    return;
  }
  if (raf || !seen.size) return;
  last = performance.now();
  for (const g of seen) g.at = last;
  raf = requestAnimationFrame(frame);
}


function join() {
  if (users++) return;
  Object.assign(point, { x: innerWidth * 0.8, y: innerHeight * 0.3 });
  onPause(wake);
}

function leave() {
  if (--users) return;
  offPause(wake);
  cancelAnimationFrame(raf);
  raf = 0;
}

export class Gaze {
  box: HTMLElement;
  view: FaceView;
  on = false;
  near = true;
  /** 最後に動かした時刻 */
  at = 0;
  x = 0;
  y = 0;
  tx = 0;
  ty = 0;

  sight = (is: boolean) => {
    this.at = performance.now();
    seen[is ? 'add' : 'delete'](this);
    wake();
  };

  constructor(box: HTMLElement, view: FaceView) {
    this.box = box;
    this.view = view;
  }

  start() {
    if (this.on) return;
    this.on = true;
    join();
    onSight(this.box, this.sight);
  }

  stop() {
    if (!this.on) return;
    this.on = false;
    offSight(this.box, this.sight);
    seen.delete(this);
    wake();
    leave();
    this.front();
  }

  front() {
    if (!this.x && !this.y) return;
    this.x = this.y = 0;
    this.turn();
  }

  aim() {
    const r = this.box.getBoundingClientRect();
    const dx = point.x - r.left - r.width / 2;
    const dy = point.y - r.top - r.height / 2;
    const far = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, far / (r.width * REACH || 1)) / far;
    this.near = far < r.width * NEAR;
    this.tx = dx * k;
    this.ty = dy * k;
  }

  ease(now: number) {
    const k = 1 - (1 - EASE) ** Math.min(16, Math.max(0, now - this.at) / (1000 / 60));
    this.at = now;
    const dx = this.tx - this.x;
    const dy = this.ty - this.y;
    // 着いた顔は描き直さない
    if (Math.abs(dx) < 0.03 && Math.abs(dy) < 0.03) return;
    this.x += dx * k;
    this.y += dy * k;
    this.turn();
  }

  turn() {
    for (const g of this.view.layers) {
      const d = depth(g.dataset.layer!) * SWAY;
      if (d) g.setAttribute('transform', `translate(${(this.x * d).toFixed(2)} ${(this.y * d * 0.8).toFixed(2)})`);
    }
  }
}
