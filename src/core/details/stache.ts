/**
 * 役割: 口ひげ（うすい口ひげ・口ひげ・口ひげとあごひげの口ひげ）の形。口の上のふちに沿わせる。
 * 入出力: stacheOn(形, 上げる量, 口の届く範囲, 口の大きさ, えくぼをのぞいた口のはば) → { d: 土台の形, fit: 毛束を形に合わせる } /
 *   stacheLip(kind, hair, skin, stacheFor) → { lip, lipFlow }（kind が 2・3・8 のとき。それ以外は空）/ stacheLight(W) → 口ひげの毛束
 */
import { fill, mix, type Shape } from '../geom.ts';
import type { Reach } from '../fit.ts';
import { luma, shortHair, two } from './beardColor.ts';
import { locks, twin, type Dot, type Dot2, type Lock } from './beardGeom.ts';
import { LIP_SKIN } from './beardTable.ts';

/** 口ひげの形（口の中心が原点。右半分）: top = 上のふち（2つの山。まん中 → はしの手前）/ low = 下のふち（口に合わせる前。まん中 → はしの手前）/ tip = はし（細くなって下がる。巻かない・口の横へ垂らさない） */
export interface Stache {
  top: readonly Dot[];
  low: readonly Dot2[];
  tip: Dot2;
  /** 横・はしで、左右これだけの間の口の線（口の角・えくぼ）より上に置く（口よりせまい口ひげは、笑った口の内側に入るので小さくてよい） */
  clear: readonly [number, number];
  /** 横の厚みの下限（口の角が上がっている口では、上のふちも上げる。はしが針金のように細くならない） */
  thick: number;
}
const STACHE: Stache = { top: [[0, -3.6, 1], [1.9, -4], [3.9, -3.1]], low: [[0, -2.4], [1.4, -2], [2.6, -1.8], [3.6, -1.7], [4.5, -1.6]], tip: [5.7, -1.4], clear: [0.45, 0.75], thick: 0.9 };
const STACHE_WIDE: Stache = { top: [[0, -4.95, 1], [2.4, -5.5], [4.9, -4.3], [6.6, -2.5]], low: [[0, -2.1], [1.6, -1.45], [3, -1.25], [4.2, -1.22], [5.2, -1.35], [6.2, -1.45]], tip: [7.8, -1.1], clear: [0.6, 1.5], thick: 1.5 };
/** 口に合わせて下のふちをのばせる限り: まん中の高さ・はしへ行くほど上げる量・横がまん中より下がってよい量（への字の口で、口の横へ垂れない） */
const STACHE_LOW = 1.7;
const STACHE_RISE = 3;
const STACHE_SAG = 0.3;
/** 下のふちをのばした分（まん中）のうち、上のふちもいっしょに下げる割合。山の形のまま下げる（まん中だけ下げると、くちびるの山に見える・下げないと太りすぎる） */
const STACHE_SINK = 0.5;
/**
 * 口ひげの毛束（明るい紙。片側に1枚）: 上のふちから、口の角の方へななめに下ろす（横向きに流すと、上下2枚のくちびるに見える）。
 *   W = 横ののび（口を囲むひげでは、口のはばに合わせて広げる）。y は口の中心から
 */
export const stacheLight = (W: number): Lock[] => [[[[2 * W, -5.4], [3.7 * W, -3.7], [5.4 * W, -0.9]], 2.4]];
/** うすい口ひげの毛束と土台の、明るさの差の下限（0〜255） */
const STACHE_STEP = 14;
/** うすい口ひげの毛束（まばらに。土台は肌と髪を混ぜた色なので、毛束は髪の色1つ） */
const STACHE_HAIRS: Lock[] = [[[[1.6, -4], [2.7, -3], [3.9, -1.4]], 1.4]];
/**
 * 口ひげを、口の上のふちに沿わせる（口との間に目の形の肌をあけない。開いた口・歯に見える）: 下のふちを、口の上のふちから LIP_SKIN 上までのばす・上げる。
 *   lift = 口ひげを上げた量（lipLift）/ reach・mouthS = 口（無ければ、口に合わせる前の形）/ lipHalf = えくぼをのぞいた口のはばの半分 → d = 土台の形 / fit = 毛束を形に合わせて下へのばす
 */
export function stacheOn({ top, low, tip, clear, thick }: Stache, lift = 0, reach?: Reach, mouthS = 1, lipHalf = reach?.half ?? 0): { d: string; fit: (list: readonly Lock[]) => Lock[] } {
  /** 口の上のふち（口ひげの座標。左右 room の間でいちばん高い所）。口の横は、口の角の高さが続くと見る。左右でちがう口は、高い方 */
  const ridge = (x: number, room = 0.7) => {
    let y = Infinity;
    // くちびるとえくぼの間（口の紙が無い所）でも、くちびるのはしの高さをこえて下ろさない
    const at = [reach?.half ?? 0, lipHalf].map((half) => Math.min(x, half * mouthS - 0.5));
    for (const [px, py, pad] of reach?.pts ?? []) if (at.some((ax) => Math.abs(Math.abs(px * mouthS) - ax) < room)) y = Math.min(y, (py - pad) * mouthS);
    return y + lift;
  };
  const middle = Math.min(STACHE_LOW, ridge(0) - LIP_SKIN);
  const under = (x: number, y: number) => (reach ? Math.min(middle + STACHE_SAG, STACHE_LOW - (x / tip[0]) ** 2 * STACHE_RISE, ridge(x, x > tip[0] / 3 ? clear[0] : undefined) - LIP_SKIN) : y);
  /** 口に合わせてのばした分（高さ x の所。正 = 下へ） */
  const more = (x: number) => {
    let k = 0;
    while (k < low.length - 2 && low[k + 1][0] < x) k++;
    const [[ax, ay], [bx, by]] = [low[k], low[k + 1]];
    return under(x, 0) - (reach ? ay + ((by - ay) * (x - ax)) / (bx - ax) : 0);
  };
  const drop = reach ? Math.max(0, more(0)) * STACHE_SINK : 0;
  const sink = (x: number) => drop * (1 - (x / tip[0]) ** 3);
  const foot = low.map(([x, y], i): Dot => [x, i === low.length - 1 && reach ? Math.min(under(x, y), ridge(x, clear[1]) - LIP_SKIN) : under(x, y)]);
  const end: Dot = [tip[0], reach ? Math.min(tip[1], foot[foot.length - 1][1] + 0.25, ridge(tip[0], clear[1]) - LIP_SKIN) : tip[1], 1];
  return {
    d: twin([...top.map(([x, y, k]): Dot => (k ? [x, y + sink(x), 1] : [x, reach && x > tip[0] / 2 ? Math.min(y + sink(x), Math.min(under(x, 0), ridge(tip[0], clear[1]) - LIP_SKIN) - thick * (1.45 - x / tip[0])) : y + sink(x)])), end, ...foot.reverse()], 0),
    fit: (list) => list.map(([[a, b, z], w]): Lock => [[[a[0], a[1] + sink(a[0])], [b[0], b[1] + sink(b[0])], [z[0], z[1] + (reach ? Math.max(0, more(Math.min(z[0], tip[0] - 1))) : 0)]], w]),
  };
}

/** 口ひげの形に合わせる関数（beard が、口があれば口の上のふちに沿わせた物を渡す） */
type StacheFor = (form: Stache) => { d: string; fit: (list: readonly Lock[]) => Lock[] };
/** 口ひげの紙（kind が 2・3・8 のとき。口ひげの無い種類は空）: lip = 土台 / lipFlow = 毛束 */
export function stacheLip(kind: number, hair: string, skin: string, stacheFor: StacheFor): { lip: Shape[]; lipFlow: Shape[] } {
  if (kind === 2) {
    const { d, fit } = stacheFor(STACHE);
    // 毛束は土台より少しだけこい（差が強いと、しま模様に見える）。肌と毛の明るさが近い組でも、差が STACHE_STEP は残るようにする
    const tone = shortHair(hair, skin);
    const strand = 0.5 + Math.max(0.18, Math.min(0.5, STACHE_STEP / Math.abs(luma(skin) - luma(tone))));
    return { lip: [fill(d, mix(skin, tone, 0.5))], lipFlow: [fill(locks(fit(STACHE_HAIRS), 0), mix(skin, tone, strand))] };
  }
  if (kind === 3 || kind === 8) {
    const { d, fit } = stacheFor(STACHE_WIDE);
    return { lip: [fill(d, hair)], lipFlow: two(hair, '', locks(fit(stacheLight(1)), 0)) };
  }
  return { lip: [], lipFlow: [] };
}
