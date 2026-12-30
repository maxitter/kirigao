/**
 * 役割: 顔に付ける物（口・鼻・ほくろ）を、顔の紙の中に収めて、たがいに重ねないための寸法（純粋な関数）。
 * 入出力:
 *   reachOf(shapes) → Reach { up, down, half, pts } … 図形の列が、その中心 (0, 0) から届く範囲。
 *     up = いちばん上（0 以下）/ down = いちばん下（0 以上）/ half = 左右のいちばん遠い所（0 以上）。この3つは、線の太さもふくめた正確な値（曲線は EXACT 等分・丸は式で求める）
 *     pts = ふちの点 [x, y, 線の太さの半分]（距離を測る用。丸・だ円は、外側に接する多角形の角なので、本当のふちより内側にはならない）。図形が無ければ pts は空
 *   mouthReach(kind)・noseReach(kind) → Reach（大きさ 1 のとき。1回だけ作って使い回す）/ lipsReach(kind) → くちびるだけの Reach（えくぼをのぞく）
 *   mouthFloor(shape, kind, scale) → 口の中心を置ける、いちばん下の高さ（頭の座標）。口のふちのどの点も、輪郭のふちより FACE_MARGIN 以上内側になる
 *   reachFloor(shape, reach) → 大きさ 1 のまま置く物（口ひげ）の、中心を置けるいちばん下の高さ（頭の座標）
 *   dotFloor(shape, dx, r) → 中心から dx だけ横に置く丸い印（半径 r）の、中心を置けるいちばん下の高さ（頭の座標）
 *   browFloor(eye, brow, eyeS, eyeRot, browRot) → まゆの中心を置けるいちばん下の高さ（目の中心から。頭の座標。上がマイナス）。まゆの下のはしが、目（まぶた・まつ毛・ふたえの線もふくむ。左右とも）の上のはしに重ならない
 */
import { jawY } from './base.ts';
import { brow, eye, mouth, nose } from './features.ts';
import { pathPoints, type Shape } from './geom.ts';

/** 顔のふちから、これだけ内側に置く（頭の座標） */
export const FACE_MARGIN = 0.8;
/** 丸・だ円のふちを分ける数 */
const ROUND = 24;
/** 曲線を分ける数: ふちの点（距離を測る用）と、上下左右のはし（正確に測る用） */
const CURVE = 12;
const EXACT = 128;
/** まっすぐな辺は、点と点の間がこれより広くならないように、途中の点を足す（辺の途中との距離も測れる） */
const SEG = 0.5;
function dense(line: readonly (readonly [number, number])[], closed: boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[i];
    out.push([a[0], a[1]]);
    const b = line[i + 1] ?? (closed ? line[0] : undefined);
    if (!b) break;
    const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SEG);
    for (let j = 1; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  return out;
}

export interface Reach {
  up: number;
  down: number;
  half: number;
  pts: readonly (readonly [number, number, number])[];
}

export function reachOf(shapes: readonly Shape[]): Reach {
  const pts: [number, number, number][] = [];
  let [up, down, half] = [0, 0, 0];
  const span = (x0: number, x1: number, y0: number, y1: number) => {
    [up, down, half] = [Math.min(up, y0), Math.max(down, y1), Math.max(half, -x0, x1)];
  };
  for (const s of shapes) {
    const pad = s.s && s.s !== 'none' ? (s.w ?? 1) / 2 : 0;
    if (s.k === 'p') {
      for (const line of pathPoints(s.d, CURVE)) for (const [x, y] of dense(line, /z/i.test(s.d))) pts.push([x, y, pad]);
      for (const [x, y] of pathPoints(s.d, EXACT).flat()) span(x - pad, x + pad, y - pad, y + pad);
      continue;
    }
    const [rx, ry] = s.k === 'c' ? [s.r, s.r] : [s.rx, s.ry];
    const rot = s.k === 'e' ? ((s.rot ?? 0) * Math.PI) / 180 : 0;
    const [cos, sin] = [Math.cos(rot), Math.sin(rot)];
    // 外側に接する多角形の角（本当のふちより、少し外）
    const out = 1 / Math.cos(Math.PI / ROUND);
    for (let k = 0; k < ROUND; k++) {
      const a = (k / ROUND) * Math.PI * 2;
      const [dx, dy] = [rx * out * Math.cos(a), ry * out * Math.sin(a)];
      pts.push([s.x + dx * cos - dy * sin, s.y + dx * sin + dy * cos, pad]);
    }
    const [ex, ey] = [Math.hypot(rx * cos, ry * sin) + pad, Math.hypot(rx * sin, ry * cos) + pad];
    span(s.x - ex, s.x + ex, s.y - ey, s.y + ey);
  }
  return { up, down, half, pts };
}

const byKind = (make: (kind: number) => Reach) => {
  const kept = new Map<number, Reach>();
  return (kind: number): Reach => {
    let reach = kept.get(kind);
    if (!reach) kept.set(kind, (reach = make(kind)));
    return reach;
  };
};
// 色は形に関係ない
export const mouthReach = byKind((kind) => reachOf(mouth(kind, '#000000')));
/** くちびる（口の紙のうち、うすく重ねる肌の影＝えくぼをのぞいた物）の届く範囲。ひげの紙が口のまわりにあける穴は、これだけをよける */
export const lipsReach = byKind((kind) => reachOf(mouth(kind, '#000000').filter((s) => s.o === undefined)));
export const noseReach = byKind((kind) => reachOf(nose(kind, '#000000')));
/** 左右で形のちがう目は、両方を合わせた形で測る */
const eyeReach = byKind((kind) => {
  const { r, l } = eye(kind);
  return reachOf(l ? [...r, ...l] : r);
});
const browReach = byKind((kind) => reachOf(brow(kind, '#000000')));

/** まゆと目の間に、これだけあける（頭の座標） */
export const BROW_GAP = 0.3;
/** まゆは、目の中心よりこれだけ外にある（頭の座標。draw.ts の browDx） */
export const BROW_DX = 0.3;
/** 横に分けて比べるときの、1ますのはば（頭の座標） */
const COL = 0.5;
/** ふちの点を (rot 度回して s 倍し、dx ずらして) 横のますに分け、ますごとのいちばん上（side -1）・いちばん下（side 1）を返す */
function profile(reach: Reach, s: number, rot: number, dx: number, side: 1 | -1): Map<number, number> {
  const out = new Map<number, number>();
  const [cos, sin] = [Math.cos((rot * Math.PI) / 180) * s, Math.sin((rot * Math.PI) / 180) * s];
  for (const [px, py, pad] of reach.pts) {
    const [x, y, p] = [px * cos - py * sin + dx, px * sin + py * cos, pad * s];
    // 点と点の間もぬけないように、となりのますまで広げる
    for (let c = Math.floor((x - p) / COL - 0.5); c <= Math.floor((x + p) / COL + 0.5); c++) {
      const v = y + side * p;
      const had = out.get(c);
      if (had === undefined || (v - had) * side > 0) out.set(c, v);
    }
  }
  return out;
}
const browFloors = new Map<string, number>();
export function browFloor(eyeKind: number, browKind: number, eyeS: number, eyeRot: number, browRot: number): number {
  const key = `${eyeKind}|${browKind}|${eyeS}|${eyeRot}|${browRot}`;
  let y = browFloors.get(key);
  if (y === undefined) {
    y = Infinity;
    const lids = profile(eyeReach(eyeKind), eyeS, eyeRot, 0, -1);
    for (const [c, low] of profile(browReach(browKind), 1, browRot, BROW_DX, 1)) {
      const lid = lids.get(c);
      if (lid !== undefined) y = Math.min(y, lid - low - BROW_GAP);
    }
    browFloors.set(key, y);
  }
  return y;
}

const floors = new Map<string, number>();
export function mouthFloor(shape: number, kind: number, scale: number): number {
  const key = `${shape}|${kind}|${scale}`;
  let y = floors.get(key);
  if (y === undefined) {
    y = Infinity;
    for (const [px, py, pad] of mouthReach(kind).pts) y = Math.min(y, jawY(shape, (Math.abs(px) + pad) * scale) - (py + pad) * scale - FACE_MARGIN);
    floors.set(key, y);
  }
  return y;
}

/** 口のかたまり（大きさ 1 のまま置く物。口ひげ）の中心を置ける、いちばん下の高さ（頭の座標） */
export function reachFloor(shape: number, reach: Reach): number {
  let y = Infinity;
  for (const [px, py, pad] of reach.pts) y = Math.min(y, jawY(shape, Math.abs(px) + pad) - (py + pad) - FACE_MARGIN);
  return y;
}

/** 点（ほくろ）の中心を置ける、いちばん下の高さ。点を囲む正方形の、外・下の角で測る（丸のふちで測るより少し内側になる。安全側の決まり） */
export const dotFloor = (shape: number, dx: number, r: number) => jawY(shape, Math.abs(dx) + r) - r - FACE_MARGIN;
