/**
 * 役割: 紙の質感を、紙1枚ごとに、その形へ切り抜いて貼る（純粋な関数）。画面にではなく紙に貼るので、紙が動けば質感も一緒に動く。
 *   軽くする決まり: 1つの層（同じ紙から切った形の集まり）に、切り抜き1つ。形ごとに貼ると、描く時間が何倍にもなる
 * 入出力:
 *   grainDefs(href, id) → 質感の画像の定義（<defs> に1回だけ置く）
 *   grainPlan(groups, apart?) → 層ごとに「描いたあとに、どの層の質感を貼るか」
 *   grainOn(group, id) → その層の形へ貼る SVG。その層と同じ切り抜き（clip・mask）の中に置く
 *   grainSheet(box, id) → 四角 [左, 上, 右, 下] いっぱいに貼る SVG（背景の紙）
 *   GRAIN_TILE … 画像1枚ぶんの大きさ（枠 100 に対して）。画像は、継ぎ目なく並べられる正方形
 */
import type { Group } from './draw.ts';
export declare const GRAIN_TILE = 45;
type Box = readonly [number, number, number, number];
/** groups[i] を描いたあとに質感を貼る層（無ければ undefined）。apart: 層を1枚ずつ動かす描き方。まとめずに、それぞれの紙へ貼る */
export declare function grainPlan(groups: readonly Group[], apart?: boolean): (Group | undefined)[];
export declare const grainDefs: (href: string, id: string) => string;
export declare function grainOn(g: Group, id: string): string;
export declare const grainSheet: (box: Box, id: string) => string;
export {};
