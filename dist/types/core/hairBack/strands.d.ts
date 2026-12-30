/**
 * 役割: うしろ髪の紙の道具（面・左右の対・毛束・結び目）と、どの髪型も使うふちの線
 * 入出力: sheet(rest) → 後ろ髪の面のパス / both・pair → 左右の対の紙 / lock・locks → 毛束（先の分かれ方 FORK_2・FORK_3）/ tie・ties → 結び目（ゴム）
 *   RIM・RIM_UP … 横の髪の外のふちのはじまり / NAPE … うなじの面 / r2 → 小数 2 けたに丸めた数
 */
import { type Pt, type Shape } from '../geom.ts';
/** 後ろ髪の面（頭のてっぺんから続けて、長さ y まで）。右半分を渡す */
export declare const sheet: (rest: string) => string;
/** 左右の対（右を描いて反転）。左右ははなれていて影が重ならないので、1つのパスにまとめる（描く図形の数を増やさない） */
export declare const both: (d: string, c: string) => Shape[];
/** 点の列から作る紙を、左右の対に */
export declare const pair: (pts: readonly Pt[], c: string) => Shape[];
export declare const r2: (v: number) => number;
/** 毛束の通り道の点: [x, y, 太さの半分] */
export type Rib = readonly [x: number, y: number, half: number];
/** 毛先をいくつかにばらけさせる角の点（根もとから見て左のふちから右のふちへの順）: [横の位置（太さの半分を 1 とする。左が -1）, 先への長さ]。先・切れこみ・先… と交互に並べる */
type Fork = readonly (readonly [across: number, along: number])[];
/** 結んだ束の毛先: 長さのちがう2つ・3つ */
export declare const FORK_2: Fork;
export declare const FORK_3: Fork;
/**
 * 毛束の紙: 通り道の点ごとに太さを決めて、なめらかなふちの紙にする（根もとでしぼる・まん中でふくらむ・先で細くなるを、点の太さで作る）。
 *   先は、最後の太さが 0 ならとがり、0 より大きければ丸く終わる（fork を渡すと、2〜3 の毛先に分かれる）。根もとは切りっぱなし（結び目・頭の髪・顔のうしろにかくす）
 */
export declare function lock(spine: readonly Rib[], fork?: Fork): string;
/** 毛束を左右に */
export declare const locks: (spine: readonly Rib[], c: string, fork?: Fork) => Shape[];
/** 結び目（ゴム）: 毛束の根もとに巻く短い帯。まん中 (x, y)・はば half × 2・向き turn（度。0 は横。束の向きと直角にする）・太さ w。両はしは束のふちから同じくらい少しだけ出す（片方だけ長いと、うしろの髪の上に浮いて見える） */
export declare const tie: (x: number, y: number, half: number, turn: number, f: string, w?: number) => Shape;
/** 左右の結び目 */
export declare const ties: (x: number, y: number, half: number, turn: number, f: string, w?: number) => Shape[];
/** 横の髪（over）の外のふちのはじまり: 前髪の輪郭（TOP）の内がわから、頭の丸みに沿って下りる（枠の高さのとちゅうで急に始めると、頭の横に小さな角が出る） */
export declare const RIM = "M77.2 33 C78.6 36.4 79.2 40 79.2 43";
/** RIM を下から上へ（lock と同じ回り方。逆に回すと、1つのパスの中で重なった所が抜ける） */
export declare const RIM_UP = "C79.2 40 78.6 36.4 77.2 33 Z";
/** 結んだ髪のうなじ（首のうしろ。耳のうしろから首の横へせばまる）。右半分 */
export declare const NAPE = "M50 56 L67.4 56 C67.8 63 66.8 69.4 64.4 74.4 C63 77.4 62.4 80 62.2 84 L50 84";
export {};
