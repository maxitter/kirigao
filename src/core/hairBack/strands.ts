/**
 * 役割: うしろ髪の紙の道具（面・左右の対・毛束・結び目）と、どの髪型も使うふちの線
 * 入出力: sheet(rest) → 後ろ髪の面のパス / both・pair → 左右の対の紙 / lock・locks → 毛束（先の分かれ方 FORK_2・FORK_3）/ tie・ties → 結び目（ゴム）
 *   RIM・RIM_UP … 横の髪の外のふちのはじまり / NAPE … うなじの面 / r2 → 小数 2 けたに丸めた数
 */
import { blob, flip, line, soft, sym, type Pt, type Shape } from '../geom.ts';
import { TOP } from '../hairFront.ts';

/** 後ろ髪の面（頭のてっぺんから続けて、長さ y まで）。右半分を渡す */
export const sheet = (rest: string) => sym(`${TOP} ${rest}`);
/** 左右の対（右を描いて反転）。左右ははなれていて影が重ならないので、1つのパスにまとめる（描く図形の数を増やさない） */
export const both = (d: string, c: string): Shape[] => [soft(`${d} ${flip(d)}`, c)];
const mirror = (pts: readonly Pt[]): Pt[] => pts.map((p): Pt => (p[2] ? [100 - p[0], p[1], 1] : [100 - p[0], p[1]]));
/** 点の列から作る紙を、左右の対に */
export const pair = (pts: readonly Pt[], c: string): Shape[] => [soft(`${blob(pts)} ${blob(mirror(pts))}`, c)];
export const r2 = (v: number) => Math.round(v * 100) / 100;

/** 毛束の通り道の点: [x, y, 太さの半分] */
export type Rib = readonly [x: number, y: number, half: number];
/** 毛先をいくつかにばらけさせる角の点（根もとから見て左のふちから右のふちへの順）: [横の位置（太さの半分を 1 とする。左が -1）, 先への長さ]。先・切れこみ・先… と交互に並べる */
type Fork = readonly (readonly [across: number, along: number])[];
/** 結んだ束の毛先: 長さのちがう2つ・3つ */
export const FORK_2: Fork = [[-0.7, 3.2], [-0.05, -1.6], [0.5, 5.2]];
export const FORK_3: Fork = [[-0.95, 2.4], [-0.45, -0.8], [-0.05, 5.4], [0.4, 0.2], [0.85, 3.4]];
/**
 * 毛束の紙: 通り道の点ごとに太さを決めて、なめらかなふちの紙にする（根もとでしぼる・まん中でふくらむ・先で細くなるを、点の太さで作る）。
 *   先は、最後の太さが 0 ならとがり、0 より大きければ丸く終わる（fork を渡すと、2〜3 の毛先に分かれる）。根もとは切りっぱなし（結び目・頭の髪・顔のうしろにかくす）
 */
export function lock(spine: readonly Rib[], fork?: Fork): string {
  const last = spine.length - 1;
  const left: Pt[] = [];
  const right: Pt[] = [];
  let cap: Pt[] = [];
  spine.forEach(([x, y, half], i) => {
    const [ax, ay] = spine[Math.max(0, i - 1)];
    const [bx, by] = spine[Math.min(last, i + 1)];
    const len = Math.hypot(bx - ax, by - ay);
    const [tx, ty] = [(bx - ax) / len, (by - ay) / len];
    if (i === last && fork) {
      left.push([x - ty * half, y + tx * half]);
      right.push([x + ty * half, y - tx * half]);
      cap = fork.map(([across, along]): Pt => [x + ty * half * across + tx * along, y - tx * half * across + ty * along, 1]);
    } else if (i === last) cap = half ? [[x - ty * half, y + tx * half], [x + tx * half * 0.9, y + ty * half * 0.9], [x + ty * half, y - tx * half]] : [[x, y, 1]];
    else if (i === 0) {
      left.push([x - ty * half, y + tx * half, 1]);
      right.push([x + ty * half, y - tx * half, 1]);
    } else {
      left.push([x - ty * half, y + tx * half]);
      right.push([x + ty * half, y - tx * half]);
    }
  });
  return blob([...left, ...cap, ...right.reverse()]);
}
/** 毛束を左右に */
export const locks = (spine: readonly Rib[], c: string, fork?: Fork): Shape[] => both(lock(spine, fork), c);

/** 結び目（ゴム）: 毛束の根もとに巻く短い帯。まん中 (x, y)・はば half × 2・向き turn（度。0 は横。束の向きと直角にする）・太さ w。両はしは束のふちから同じくらい少しだけ出す（片方だけ長いと、うしろの髪の上に浮いて見える） */
export const tie = (x: number, y: number, half: number, turn: number, f: string, w = 2.4): Shape => {
  const a = (turn * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a) * half, Math.sin(a) * half];
  return line(`M${r2(x - dx)} ${r2(y - dy)} Q${r2(x - dy * 0.3)} ${r2(y + dx * 0.3)} ${r2(x + dx)} ${r2(y + dy)}`, f, w);
};
/** 左右の結び目 */
export const ties = (x: number, y: number, half: number, turn: number, f: string, w?: number): Shape[] => [tie(x, y, half, turn, f, w), tie(100 - x, y, half, -turn, f, w)];

/** 横の髪（over）の外のふちのはじまり: 前髪の輪郭（TOP）の内がわから、頭の丸みに沿って下りる（枠の高さのとちゅうで急に始めると、頭の横に小さな角が出る） */
export const RIM = 'M77.2 33 C78.6 36.4 79.2 40 79.2 43';
/** RIM を下から上へ（lock と同じ回り方。逆に回すと、1つのパスの中で重なった所が抜ける） */
export const RIM_UP = 'C79.2 40 78.6 36.4 77.2 33 Z';
/** 結んだ髪のうなじ（首のうしろ。耳のうしろから首の横へせばまる）。右半分 */
export const NAPE = 'M50 56 L67.4 56 C67.8 63 66.8 69.4 64.4 74.4 C63 77.4 62.4 80 62.2 84 L50 84';
