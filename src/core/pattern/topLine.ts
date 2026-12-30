/**
 * 役割: 型紙の約束 2 の寸法。髪の「上のふちの線」（横の位置ごとの、いちばん上の高さ）を、形から測る（純粋な関数）。
 * 入出力: topLine(shapes) → TopLine … 図形の列のいちばん上のふち。頭の丸み（TOP。うしろ髪の面が必ず持つ）より下にはしない。線の太さの半分をふくむ。塗りの無い線（うず）は数えない
 *   heightAt(line, x) → その x での高さ（髪の座標。小さいほど上。測る範囲の外はいちばん近いはし）
 *   hiddenShare(line, ball) → だ円の玉のうち、線より下（＝ 前髪のうしろ）に入る面積の割合（0〜1）
 *   pocket(line, ball) → 玉の下と線の間に、囲まれて残るすきまの面積
 *   CROWN … 頭の丸みだけの線（ふつうの前髪は、みなこの線）
 *   測るのは1回だけ: 呼ぶ側（hairBack/buns.ts）が、前髪ごとに控える
 */
import { mirrorBack, pathPoints, type Shape } from '../geom.ts';
import { TOP } from '../hairFront.ts';

/** 横の位置ごとの高さ（FROM から STEP ごと） */
export type TopLine = Float64Array;
const [FROM, STEP, COUNT] = [10, 0.25, 321];
/** 曲線1本・だ円1つを分ける数 */
const [CURVE, ROUND] = [24, 64];
/** 髪の土台の線の太さの半分（geom.ts の soft） */
const HALF_INK = 0.6;

type Dot = readonly [number, number];
/** 辺1本を線に書き足す（pad = 線の太さの半分） */
function put(line: TopLine, [ax, ay]: Dot, [bx, by]: Dot, pad: number): void {
  if (ax > bx) [ax, ay, bx, by] = [bx, by, ax, ay];
  const last = Math.min(COUNT - 1, Math.floor((bx - FROM) / STEP));
  for (let i = Math.max(0, Math.ceil((ax - FROM) / STEP)); i <= last; i++) {
    const y = (ax === bx ? Math.min(ay, by) : ay + ((by - ay) * (FROM + i * STEP - ax)) / (bx - ax)) - pad;
    if (y < line[i]) line[i] = y;
  }
}
const loopsOf = (s: Shape): Dot[][] => {
  if (s.k === 'p') return pathPoints(s.d, CURVE);
  const [rx, ry, rot] = s.k === 'c' ? [s.r, s.r, 0] : [s.rx, s.ry, ((s.rot ?? 0) * Math.PI) / 180];
  const [cos, sin] = [Math.cos(rot), Math.sin(rot)];
  return [Array.from({ length: ROUND }, (_, k): Dot => {
    const [u, v] = [rx * Math.cos((k * 2 * Math.PI) / ROUND), ry * Math.sin((k * 2 * Math.PI) / ROUND)];
    return [s.x + u * cos - v * sin, s.y + u * sin + v * cos];
  })];
};
const draw = (line: TopLine, loops: readonly (readonly Dot[])[], pad: number): TopLine => {
  for (const l of loops) for (let k = 0; k < l.length; k++) put(line, l[k], l[(k + 1) % l.length], pad);
  return line;
};

export const CROWN: TopLine = draw(new Float64Array(COUNT).fill(Infinity), pathPoints(`${TOP} ${mirrorBack(TOP).replace(/^C/, 'L20.8 43 C')} Z`, CURVE), HALF_INK);

export function topLine(shapes: readonly Shape[]): TopLine {
  const line = CROWN.slice();
  for (const s of shapes) if (s.f) draw(line, loopsOf(s), s.s ? (s.w ?? 1) / 2 : 0);
  return line;
}
export const heightAt = (line: TopLine, x: number): number => line[Math.max(0, Math.min(COUNT - 1, Math.round((x - FROM) / STEP)))];

/** 玉の下と線の間がこれより細い所は、ふれているとみなす（影と線の太さでつながって見える） */
const TOUCH = 0.5;
/** 玉（だ円）。まん中と半径 */
export interface Round {
  x: number;
  y: number;
  rx: number;
  ry: number;
}
/** 玉の下と線の間に、囲まれて残るすきま（玉の下に背景がのぞく小さな穴）のうち、いちばん大きい物の面積（髪の座標）。玉の外へ開いているすきまは数えない */
export function pocket(line: TopLine, { x, y, rx, ry }: Round): number {
  let [most, open, shut] = [0, 0, false];
  for (let i = Math.max(0, Math.ceil((x - rx - FROM) / STEP)); i < COUNT; i++) {
    const u = (FROM + i * STEP - x) / rx;
    if (u >= 1) break;
    const gap = line[i] - y - ry * Math.sqrt(Math.max(0, 1 - u * u));
    if (gap > TOUCH) open += gap * STEP;
    else {
      if (shut) most = Math.max(most, open);
      [open, shut] = [0, true];
    }
  }
  return most;
}
export function hiddenShare(line: TopLine, { x, y, rx, ry }: Round): number {
  let [all, hidden] = [0, 0];
  for (let i = Math.max(0, Math.ceil((x - rx - FROM) / STEP)); i < COUNT; i++) {
    const u = (FROM + i * STEP - x) / rx;
    if (u >= 1) break;
    const half = ry * Math.sqrt(Math.max(0, 1 - u * u));
    all += 2 * half;
    hidden += Math.max(0, Math.min(2 * half, y + half - line[i]));
  }
  return all ? hidden / all : 0;
}
