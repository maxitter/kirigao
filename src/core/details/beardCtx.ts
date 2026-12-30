/**
 * 役割: ひげの寸法の計算（口をよける穴・鼻の下の口ひげのふち・あごの先の高さ）。種類ごとのひげは、これを見て形を作る。
 * 入出力: beardCtx(kind, hair, m, shape, hem, dip, mouthKind, mouthS, skin) → Ctx（頭の座標。m = 口の高さ / hem・dip = 服のえりの高さ〔枠の座標〕）
 *   mouthAt(dx) → 口の紙が、列 dx で届く [上, 下] の高さ / hole() → 口をよける穴のパス / holeLow・holeBoth → 穴の下のふち / lipEdge・stache・lipLocks → 鼻の下の上のふちと毛束
 */
import { chinY, jawY } from '../base.ts';
import { lipsReach, mouthReach, type Reach } from '../fit.ts';
import type { Shape } from '../geom.ts';
import { strandTones, two } from './beardColor.ts';
import { smooth, type Dot, type Dot2, type Lock } from './beardGeom.ts';
import { edgeOf, type Edge } from './beardEdge.ts';
import { filledReach, HOLE_FINE, partsOf, TALL, thin } from './beardMouth.ts';
import { BAND_HARD, HOLE_CLEAR, HOLE_EASE, HOLE_TOP, LIP_BAND, MOUTH_BEARDS, MOUTH_CLEAR, SIDE_BAND } from './beardTable.ts';
import { r2 } from './round.ts';

/** 種類ごとのひげが見る寸法。m = 口の高さ / mouthS = 口の大きさ / c = あごの先の高さ / H = 穴の横の半分 / mid = 口のまん中の高さ / low = 口の下のはし＋あき / S = 鼻の下のひげの横の広がり */
export interface Ctx {
  hair: string;
  skin: string;
  shape: number;
  m: number;
  mouthS: number;
  mouthKind: number;
  hem: number;
  dip: number;
  c: number;
  edge: Edge;
  deep: string;
  two: (dark: string, pale: string) => Shape[];
  reach: Reach;
  mouthAt: (dx: number, pts?: Reach['pts']) => [number, number];
  H: number;
  mid: number;
  low: number;
  S: number;
  holeLow: (dx: number, pts?: Reach['pts']) => number;
  holeBoth: (dx: number) => number;
  hole: () => string;
  lipEdge: (dx: number, y: number) => [number, number];
  stache: Dot[];
  lipLocks: (list: Lock[]) => Lock[];
}

export function beardCtx(kind: number, hair: string, m: number, shape: number, hem: number, dip: number, mouthKind: number, mouthS: number, skin: string): Ctx {
  const c = chinY(shape);
  const edge = edgeOf(shape);
  /** あごのひげがよける口: 口をかこむひげはくちびるだけ（うすい肌の影＝えくぼ・下くちびるの影は描かないので、よけない）。口をかこまないひげは、影もよける */
  const reach = filledReach((MOUTH_BEARDS.includes(kind) ? lipsReach : mouthReach)(mouthKind));
  // ---- 口をよける穴

  /** 口の紙（あきを足す）が、列 dx で届く [上, 下] の高さ。その列に口が無ければ [Infinity, -Infinity] */
  const mouthAt = (dx: number, pts = reach.pts): [number, number] => {
    let [top, low] = [Infinity, -Infinity];
    for (const [px, py, pad] of pts) {
      const r = pad * mouthS + HOLE_CLEAR;
      const d = dx - px * mouthS;
      if (Math.abs(d) >= r) continue;
      const h = Math.sqrt(r * r - d * d);
      top = Math.min(top, m + py * mouthS - h);
      low = Math.max(low, m + py * mouthS + h);
    }
    return [top, low];
  };
  /** 穴の横の半分（口の角＋あき） */
  const H = reach.half * mouthS + HOLE_CLEAR;
  const mid = m + ((reach.up + reach.down) / 2) * mouthS;
  /** 穴の下のふち: 口のふち＋あき（口の形のまま。外へ広げない）。あごのふちの BAND_HARD 上より下へは行かない */
  const holeLow = (dx: number, pts = reach.pts) => {
    const low = mouthAt(dx, pts)[1];
    if (low === -Infinity) return mid;
    return Math.min(low, jawY(shape, dx) - BAND_HARD);
  };
  /** 左右どちらの口のふちもよける高さ（ひげの紙は左右対称・口は片方へ寄ることがある） */
  const holeBoth = (dx: number) => Math.max(holeLow(dx), holeLow(-dx));
  /** 穴は、口のはなれた線ごとに1つ（むすっの下くちびるの影。まとめてあけると、間の肌が歯に見える）。うすい肌の影（えくぼ）にはあけない（口の両わきに明るい肌の玉が残る） */
  const hole = (): string =>
    partsOf(mouthKind, HOLE_CLEAR / mouthS)
      .map((pts) => {
        const reachOn = (n: 0 | 1): [number, number] => [Math.min(...pts.map((at) => at[n] - at[2])) * mouthS - HOLE_CLEAR, Math.max(...pts.map((at) => at[n] + at[2])) * mouthS + HOLE_CLEAR];
        const [[a, b], [top, foot]] = [reachOn(0), reachOn(1)];
        // たて長の曲がった線（えくぼ）は、行ごとに左右のふちをとる（列ごとに上下のふちをとると、曲がりの内側に三日月の肌が残る）
        const tall = foot - top > (b - a) * TALL;
        const [u0, u1] = tall ? [top, foot] : [a, b];
        const cut = tall ? pts.map(([x, y, pad]) => [y, x, pad] as const) : pts;
        const span = (u: number) => mouthAt(u, cut).map((v) => (tall ? v - m : v));
        const us = Array.from({ length: HOLE_FINE + 1 }, (_, i) => (u0 + u1) / 2 + ((u1 - u0) / 2) * 0.995 * Math.cos((Math.PI * i) / HOLE_FINE)).filter((u) => mouthAt(u, cut)[0] < Infinity);
        /** 上のふちを口へ近づける量 */
        const near = (u: number) => (HOLE_CLEAR - HOLE_TOP) * smooth(Math.min(u - u0, u1 - u) / HOLE_EASE);
        const over = us.map((u): Dot2 => (tall ? [50 + span(u)[1], m + u] : [50 + u, span(u)[0] + near(u)]));
        const under = us.map((u): Dot2 => (tall ? [50 + span(u)[0], m + u] : [50 + u, holeLow(u, pts)])).reverse();
        return `M${[...thin(over), ...thin(under)].map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z`;
      })
      .join('');
  /** 口の下のはし＋あき */
  const low = m + reach.down * mouthS + MOUTH_CLEAR;

  // ---- 鼻の下（口ひげの部分）の上のふち: 2つの山。穴の上に LIP_BAND 以上の太さを残す
  const S = Math.max(H + SIDE_BAND, 7.2);
  const lipEdge = (dx: number, y: number): [number, number] => {
    let top = y;
    for (const d of [-0.8, 0, 0.8]) top = Math.min(top, mouthAt(dx + d)[0] - LIP_BAND, mouthAt(-dx - d)[0] - LIP_BAND);
    return [dx, top];
  };
  const stache: Dot[] = [[...lipEdge(0, m - 4.7), 1], lipEdge(S * 0.32, m - 5.5), lipEdge(S * 0.64, m - 4.7)];

  /** 口ひげの毛束を、鼻の下のひげの上のふちに合わせて置く */
  const lipLocks = (list: Lock[]): Lock[] => {
    const up = ([x, y]: Dot2): Dot2 => [x, lipEdge(x, m - 5.5)[1] + 5.5 + y];
    return list.map(([[a, b, z], w]): Lock => [[up(a), up(b), up(z)], w]);
  };

  return { hair, skin, shape, m, mouthS, mouthKind, hem, dip, c, edge, deep: strandTones(hair).deep, two: (dark, pale) => two(hair, dark, pale), reach, mouthAt, H, mid, low, S, holeLow, holeBoth, hole, lipEdge, stache, lipLocks };
}
