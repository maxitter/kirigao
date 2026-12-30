/**
 * 役割: 型紙の約束 3 の寸法を測る道具。図形を細かい升目に塗る（純粋な関数）。枠の座標。
 * 入出力: Area … 塗る範囲（升目 1 つは 1 / FINE）/ areaOf(shapes) → 図形の列がちょうど入る範囲 / trace(shapes, move?) → 図形の列の辺（枠の座標）/ ink(traced, area, mirror?) → Uint8Array（塗られた升目 = 1）
 *   move = 図形の座標 → 枠の座標 [横の倍率, 縦の倍率, 右へ, 下へ] / mirror = 左右を返して塗る（左の半分を、右と同じ向きで測る）
 *   線は、辺からの距離で塗る（端と角は丸。影は塗らない）
 */
import { type Shape } from '../geom.ts';
export declare const FINE = 8;
export interface Area {
    x: number;
    y: number;
    cols: number;
    rows: number;
}
export type Move = readonly [sx: number, sy: number, dx: number, dy: number];
/** 図形の列が入る範囲（まわりに 1 ずつ足す）。右の半分（x ≥ 50）だけ */
export declare function areaOf(shapes: readonly Shape[]): Area;
/** 図形1つの辺 [ax, ay, bx, by, …]（枠の座標）。塗りの無い線は、終わりと始まりをつながない */
interface Edges {
    fill: boolean;
    /** ペンの丸の半径（写した後の [横, 縦]）。0 は線なし */
    pen: readonly [number, number];
    at: Float64Array;
}
export type Traced = readonly Edges[];
/** 図形の列を、枠の座標の辺にする（左右を測る時も、読むのは1回） */
export declare function trace(shapes: readonly Shape[], [sx, sy, dx, dy]?: Move): Traced;
export declare function ink(shapes: Traced, area: Area, mirror?: boolean): Uint8Array;
export {};
