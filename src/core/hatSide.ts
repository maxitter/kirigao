/**
 * 役割: 帽子の横へ出る髪を、丸く収める切り抜きの形を作る（純粋な計算）。
 *   深くかぶる帽子は、帽子の高さ（hatY）より上の髪を描かない。髪が帽子より横へ広いと（アフロ・ロングのウェーブなど）、帽子の横に髪の水平な切り口が見える。
 *   そこで、帽子のすその角から髪の外のはしへ、丸く下りる肩の形で切る（帽子の下から、髪がふくらんで出て見える）。
 * 入出力: hatSide(groups, cutY, edgeX) → 切り抜きのパス（枠の座標。この形の中だけ描く）| undefined
 *   groups: 絵の層（帽子で切る髪の層 clip = 'hair' だけを読む）/ cutY: 切る高さ（枠の座標）/ edgeX: 帽子のすその右の角の x（枠の座標）
 *   undefined: 髪が帽子の角より MIN_OUT 以上外へ出ていない（今までどおり、高さ cutY の横線で切る。絵は変わらない）
 *   形: まん中（帽子の幅）は高さ cutY の横線。その外は、帽子の角（より INSET 内）から、髪のいちばん外のはし（cutY から cutY + HAT_SIDE_DROP までの間で測る）へ下りるだ円の弧。
 *       弧の終わりより外・下は、切らない（肩へ広がる長い髪はそのまま）
 */
import { matOf } from './bounds.ts';
import type { Group } from './draw.ts';
import { pathPoints, type Shape } from './geom.ts';

/** 弧が下りる高さ（枠の座標）。帽子の角からこれだけ下で、髪のいちばん外のはしに着く */
export const HAT_SIDE_DROP = 6.5;
/** 弧のはじまりは、帽子の角よりこれだけ内（帽子の紙の下にかくれる）。大きくすると、帽子の角の下で髪が下がり、帽子と髪の間にすき間があく */
const INSET = 0.3;
/** 髪のはしは点に分けて測る。その粗さの分だけ、弧の終わりを外へ取る */
const PAD = 0.6;
/** 髪が帽子の角よりこれ以上外へ出ているときだけ、弧にする */
const MIN_OUT = 0.8;
/** だ円の4分の1を、三次ベジェで描くときの係数 */
const K = 0.5523;

/** 円を 24 方向に分けた単位円の点。円・だ円の図形ごとに三角関数を呼び直さない（値は、そのつど計算するのと同じ） */
const RING: readonly (readonly [number, number])[] = Array.from({ length: 24 }, (_, a) => [Math.cos((a * Math.PI) / 12), Math.sin((a * Math.PI) / 12)] as const);

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * 図形の、切る高さ high から高さ low までの間にある所の、まん中（x = 50）からの横の距離のいちばん大きい値（枠の座標）。無ければ 0。
 * high より上は測らない（帽子にかくれて描かない所。頭の上を回って横へ流れる毛束の見えない広がりまで髪の幅に数えると、弧が横へ広がりすぎて、アフロの山がななめに切れてとがる）。
 * ふちを点の列にして測る。高さ low・high をまたぐ辺は、ちょうどその高さでの位置も測る
 * （下へ行くほど広がる髪で、点と点の間の広がりを見のがすと、弧の終わりが髪のはしに届かず、弧の下に小さな段が残る）
 */
function reach(s: Shape, t: string | undefined, low: number, high: number): number {
  const m = matOf(t);
  if (!m) return 0;
  const pad = s.k === 'p' && s.s && s.w ? s.w / 2 : 0;
  // 塗る形は閉じている（終わりの点からはじめの点へ戻る辺も見る）。線だけの形は戻らない
  const closed = s.k !== 'p' || !!s.f || !s.s;
  let loops: (readonly [number, number])[][];
  if (s.k === 'p') loops = pathPoints(s.d);
  else {
    const r = s.k === 'c' ? s.r : Math.max(s.rx, s.ry);
    loops = [RING.map(([cos, sin]): [number, number] => [s.x + r * cos, s.y + r * sin])];
  }
  let w = 0;
  for (const loop of loops) {
    let [px, py] = [NaN, NaN];
    for (let i = 0; i < loop.length + (closed ? 1 : 0); i++) {
      const [lx, ly] = loop[i % loop.length];
      const [x, y] = [m[0] * lx + m[2] * ly + m[4], m[1] * lx + m[3] * ly + m[5]];
      if (y <= low && y >= high) w = Math.max(w, Math.abs(x - 50) + pad);
      for (const h of [low, high]) if ((py - h) * (y - h) < 0) w = Math.max(w, Math.abs(px + ((h - py) / (y - py)) * (x - px) - 50) + pad);
      [px, py] = [x, y];
    }
  }
  return w;
}

export function hatSide(groups: readonly Group[], cutY: number, edgeX: number): string | undefined {
  const low = cutY + HAT_SIDE_DROP;
  let w = 0;
  for (const g of groups) {
    if (g.clip !== 'hair') continue;
    let mine = 0;
    for (const s of g.shapes) mine = Math.max(mine, reach(s, g.t, low, cutY));
    // 切り抜く形のある層（毛束）は、その形より外へは出ない
    w = Math.max(w, g.mask ? Math.min(mine, reach(g.mask, g.t, low, cutY)) : mine);
  }
  const out = w - (edgeX - 50);
  if (out < MIN_OUT) return undefined;
  const a0 = edgeX - 50 - INSET;
  const [rx, ry] = [r2(w + PAD - a0), HAT_SIDE_DROP];
  const [l, r, top, bottom] = [r2(50 - a0), r2(50 + a0), r2(cutY), r2(low)];
  return (
    `M-40 ${bottom} H${r2(l - rx)} C${r2(l - rx)} ${r2(bottom - K * ry)} ${r2(l - K * rx)} ${top} ${l} ${top} H${r} ` +
    `C${r2(r + K * rx)} ${top} ${r2(r + rx)} ${r2(bottom - K * ry)} ${r2(r + rx)} ${bottom} H140 V260 H-40 Z`
  );
}
