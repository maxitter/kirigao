/**
 * 役割: 服の紙を作る小さな道具（丸のボタン・点の列を直線で切る・左右のえりと影を落とす紙）。
 * 入出力: up(図形, 持ち上げ)・pair(右半分のパス) → 左右のパス / pips・buttons → ボタンのパス / keep・loopPath → 点の列を切る / heldBack・caster・both・bandCaster → えりの紙（影つき）
 */
import { fill, flat, flip, pathPoints, type Shape, soft } from '../geom.ts';
import { r2 } from './round.ts';

export const up = (s: Shape, lift: number): Shape => ({ ...s, lift });
/** 右半分の形を、左右の2つの輪として1つのパスにする */
export const pair = (d: string) => `${d} ${flip(d)}`;
// ---- くり返す小さな形は、1つのパスにまとめる ----
/** 丸をいくつも並べたパス（ボタン） */
export const pips = (spots: readonly (readonly [number, number])[], r: number) =>
  spots.map(([x, y]) => { const [l, h] = [r2(r), r2(r * 1.333)]; return `M${r2(x - l)} ${y} C${r2(x - l)} ${r2(y - h)} ${r2(x + l)} ${r2(y - h)} ${r2(x + l)} ${y} C${r2(x + l)} ${r2(y + h)} ${r2(x - l)} ${r2(y + h)} ${r2(x - l)} ${y} Z`; }).join(' ');
/**
 * 前のボタンの高さ（枠の座標・まるの輪郭で）: いちばん上（枠の中に見える1つ）と間かく。紙の下のはしまで等間隔に続く。
 *   枠の中の1つは、体をいちばん下げる輪郭（おもなが 4.5）でも全部が枠の中に入り、枠のはしから 1 以上あく。次の1つは、下げない輪郭でも枠の外から始まる
 *   （どの輪郭でも、アイコンの下のはしで半分に切れたボタンが出ない。半径 1.3 まで）
 */
export const BUTTON_Y = 93.2;
export const BUTTON_STEP = 8.4;
export const COLUMN = [0, 1, 2, 3, 4].map((i) => r2(BUTTON_Y + BUTTON_STEP * i));
export const buttons = (r: number, x = 50, ys: readonly number[] = COLUMN) => pips(ys.map((y) => [x, y] as const), r);

// ---- 点の列を直線で切る（柄・線のはしを、のせる紙のふちにぴったりそろえる） ----
export type P = readonly [number, number];
/** 点の列（1つの輪）を、直線（通る点 o・向きに直角な a・そこからの距離 at）の片側（sign）だけ残して切る */
export const keep = (pts: readonly P[], [ox, oy]: P, [ax, ay]: P, at: number, sign: number): P[] => pts.flatMap((p, i) => {
  const q = pts[(i + 1) % pts.length];
  const far = ([x, y]: P) => ((x - ox) * ax + (y - oy) * ay - at) * sign;
  const [a, b] = [far(p), far(q)];
  const cut: P[] = a * b < 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]] : [];
  return a >= 0 ? [p, ...cut] : cut;
});
export const loopPath = (pts: readonly P[]) => `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join(' L')} Z`;

// ---- 左右のえり ----
/**
 * えりの紙（右。d は首の横の上のはしから始まる）の、首の側を影の届く分だけ切り落とした形。
 *   首の側のふち ＝ 上のはしと前の中心の側のはし（いちばん x 50 に近い点）を結ぶ線。くぼみ（曲がって紙の側へ入る深さ）の分も切る。
 *   前の中心のはしより下は切らない（左右のえりの境・えりの下の影は残す）
 */
const heldBack = (d: string, lift: number): string => {
  const pts = pathPoints(d, 14)[0].map(([x, y]): P => [x, y]);
  const [tx, ty] = pts[0];
  const foot = pts.reduce((f, [x, y], i) => (x < pts[f][0] || (x === pts[f][0] && y < pts[f][1]) ? i : f), 0);
  const [fx, fy] = pts[foot];
  const long = Math.hypot(tx - fx, fy - ty);
  const [ox, oy] = [(fy - ty) / long, (tx - fx) / long];
  /** 上のはしと前の中心を結ぶ線から、紙の側への距離 */
  const deep = ([x, y]: P) => (x - tx) * ox + (y - ty) * oy;
  const reach = (arc: readonly P[]) => Math.max(...arc.map(deep));
  // 上のはしから前の中心までの2本の道: 浅いほうが首の側・深いほうが外のふち
  const [near, outer] = [pts.slice(0, foot + 1), [pts[0], ...pts.slice(foot).reverse()]].sort((a, b) => reach(a) - reach(b));
  const cut = Math.max(0, reach(near)) + 0.7 * lift;
  const k = outer.findIndex((q) => deep(q) >= cut);
  const [a, b] = [outer[k - 1], outer[k]];
  const u = (cut - deep(a)) / (deep(b) - deep(a));
  return loopPath([[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ...outer.slice(k), [tx + (cut - (fy - ty) * oy) / ox, fy]]);
};
/**
 * 影を落とす紙（左右を1枚のパスに）。この上に、影なしのえりを重ねる
 *   紙の影は右下へ落ちるので、そのまま影を付けると、左のえりだけ首の肌に影が落ち、上のはしにかぎ形の点ができる（右には出ない）。首の側を引っこめた形（heldBack）に影を落とさせる。
 *   首の側の影は、左右同じ形の内側の紙（rim・FLAP_IN など）だけが見せる
 */
export const caster = (right: string, left: string, c: string, lift: number, w = 0.6): Shape => up({ ...fill(`${right} ${flip(left)}`, c), ...(w ? { s: c, w } : {}) } as Shape, lift);
/** 左右のえり（2枚）。d = 右のえり。1枚目 ＝ 右のえり（見える紙）と引っこめた左・2枚目 ＝ 左のえり（影なし。1枚目の左にぴったりのる） */
export const both = (d: string, c: string, lift: number): Shape[] => [caster(d, heldBack(d, lift), c, lift), flat(soft(flip(d), c, 0.6))];
/** 首を囲む1枚の紙（カーディガンの前立て）の影を落とす紙。d = 右半分。w = 見える紙の線の太さ */
export const bandCaster = (d: string, c: string, lift: number, w: number): Shape => caster(heldBack(d, lift), heldBack(d, lift), c, lift, w);
