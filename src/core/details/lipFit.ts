/**
 * 役割: 口ひげが口・あごに収まるための寸法（届く範囲・口の中心の下の限り・口ひげを上げる量）。draw.ts の layout が使う。
 * 入出力: lipReach(kind) → 口ひげの届く範囲（Reach）/ lipFloor(shape, kind) → 口の中心を置ける、いちばん下の高さ / lipLift(kind, mouthKind, mouthS) → 口ひげを上げる量
 */
import { mouthReach, reachFloor, reachOf, type Reach } from '../fit.ts';
import { LIP_GAP } from './beardTable.ts';
import { stacheLip, stacheOn } from './stache.ts';

/** 口ひげが、口の中心から届く範囲（口に合わせる前の形。口に合わせた形は、上へはこれより出ず、下へは口の上のふちまで）。口ひげの無い種類は pts が空・up は 0。種類ごとに1回だけ出す */
const lips = new Map<number, Reach>();
export function lipReach(kind: number): Reach {
  let v = lips.get(kind);
  if (!v) lips.set(kind, (v = reachOf(stacheLip(kind, '#000000', '#000000', (form) => stacheOn(form)).lip)));
  return v;
}
/** 口ひげをあごの中に収めるための、口の中心を置けるいちばん下の高さ（頭の座標）。口ひげなしは Infinity。輪郭と種類ごとに1回だけ出す */
const lipFloors = new Map<string, number>();
export function lipFloor(shape: number, kind: number): number {
  // 番号を区切って並べる（範囲の外の番号でも、別の組と同じ鍵にならない）
  const key = `${shape}:${kind}`;
  let v = lipFloors.get(key);
  if (v === undefined) lipFloors.set(key, (v = lipReach(kind).pts.length ? reachFloor(shape, lipReach(kind)) : Infinity));
  return v;
}

/** 口ひげの下のふち: 中心からの横の距離（0.25 きざみ）ごとの、いちばん下の高さ（口の中心が原点）。種類ごとに1回だけ出す */
const lipLows = new Map<number, Float64Array>();
const LOW_STEP = 0.25;
function lipLow(kind: number): Float64Array {
  let low = lipLows.get(kind);
  if (!low) {
    const r = lipReach(kind);
    low = new Float64Array(Math.ceil(r.half / LOW_STEP) + 2).fill(-Infinity);
    // 点は 0.5 おきなので、となりの目盛りにも入れる（すき間を作らない）
    for (const [x, y, pad] of r.pts) for (const d of [-1, 0, 1]) {
      const i = Math.round(Math.abs(x) / LOW_STEP) + d;
      if (i >= 0 && i < low.length) low[i] = Math.max(low[i], y + pad);
    }
    lipLows.set(kind, low);
  }
  return low;
}
/**
 * 口ひげを上げる量（0 以上。頭の座標）。口の上のふちが口ひげの下のふちにかかる口（おどろいた丸い口・口の角の上がった口・大きくした口）では、
 *   口ひげを、口の上のふちから LIP_GAP あく所まで上げる（口ひげの下のふちは、口の上のふちより下へ来ない）。口ひげなしは 0。組ごとに1回だけ出す
 */
const lipLifts = new Map<string, number>();
export function lipLift(kind: number, mouthKind: number, mouthS: number): number {
  const key = `${kind}:${mouthKind}:${mouthS}`;
  let lift = lipLifts.get(key);
  if (lift === undefined) {
    lift = 0;
    if (lipReach(kind).pts.length) {
      const low = lipLow(kind);
      for (const [x, y, pad] of mouthReach(mouthKind).pts) {
        const i = Math.round((Math.abs(x) * mouthS) / LOW_STEP);
        if (i < low.length && low[i] > -Infinity) lift = Math.max(lift, low[i] + LIP_GAP - (y - pad) * mouthS);
      }
      lift = Math.ceil(lift * 100) / 100;
    }
    lipLifts.set(key, lift);
  }
  return lift;
}
