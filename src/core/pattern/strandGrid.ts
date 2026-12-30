/**
 * 役割: 型紙の約束 3 の寸法を測る道具。図形を細かい升目に塗る（純粋な関数）。枠の座標。
 * 入出力: Area … 塗る範囲（升目 1 つは 1 / FINE）/ areaOf(shapes) → 図形の列がちょうど入る範囲 / trace(shapes, move?) → 図形の列の辺（枠の座標）/ ink(traced, area, mirror?) → Uint8Array（塗られた升目 = 1）
 *   move = 図形の座標 → 枠の座標 [横の倍率, 縦の倍率, 右へ, 下へ] / mirror = 左右を返して塗る（左の半分を、右と同じ向きで測る）
 *   線は、辺からの距離で塗る（端と角は丸。影は塗らない）
 */
import { pathPoints, type Shape } from '../geom.ts';

export const FINE = 8;
export interface Area {
  x: number;
  y: number;
  cols: number;
  rows: number;
}
export type Move = readonly [sx: number, sy: number, dx: number, dy: number];
const STAY: Move = [1, 1, 0, 0];
type Dot = readonly [number, number];
/** 曲線1本・丸1つを分ける数 */
const [CURVE, ROUND] = [8, 24];
const ring = (x: number, y: number, rx: number, ry: number, rot = 0): Dot[] => {
  const a = (rot * Math.PI) / 180;
  return Array.from({ length: ROUND }, (_, k): Dot => {
    const [u, v] = [rx * Math.cos((k * 2 * Math.PI) / ROUND), ry * Math.sin((k * 2 * Math.PI) / ROUND)];
    return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
  });
};
const loopsOf = (s: Shape): Dot[][] => (s.k === 'p' ? pathPoints(s.d, CURVE) : s.k === 'c' ? [ring(s.x, s.y, s.r, s.r)] : [ring(s.x, s.y, s.rx, s.ry, s.rot)]);

/** 図形の列が入る範囲（まわりに 1 ずつ足す）。右の半分（x ≥ 50）だけ */
export function areaOf(shapes: readonly Shape[]): Area {
  let [x1, y0, y1] = [50, Infinity, -Infinity];
  for (const s of shapes) for (const l of loopsOf(s)) for (const [x, y] of l) [x1, y0, y1] = [Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  const top = Math.floor(y0 - 1);
  return { x: 50, y: top, cols: Math.ceil(x1 + 1 - 50) * FINE, rows: Math.max(0, Math.ceil(y1 + 1 - top)) * FINE };
}

/** 図形1つの辺 [ax, ay, bx, by, …]（枠の座標）。塗りの無い線は、終わりと始まりをつながない */
interface Edges {
  fill: boolean;
  /** ペンの丸の半径（写した後の [横, 縦]）。0 は線なし */
  pen: readonly [number, number];
  at: Float64Array;
}
export type Traced = readonly Edges[];
/** 図形の列を、枠の座標の辺にする（左右を測る時も、読むのは1回） */
export function trace(shapes: readonly Shape[], [sx, sy, dx, dy]: Move = STAY): Traced {
  return shapes.map((s): Edges => {
    const at: number[] = [];
    for (const l of loopsOf(s)) {
      for (let k = 0; k < l.length - (s.f ? 0 : 1); k++) {
        const a = l[k];
        const b = l[k + 1 < l.length ? k + 1 : 0];
        at.push(sx * a[0] + dx, sy * a[1] + dy, sx * b[0] + dx, sy * b[1] + dy);
      }
    }
    const half = s.s ? (s.w ?? 1) / 2 : 0;
    return { fill: !!s.f, pen: [half * sx, half * sy], at: Float64Array.from(at) };
  });
}

/** 輪の集まりを塗る（重なりの向きを数える = SVG の nonzero） */
function pour(out: Uint8Array, { x, y, cols, rows }: Area, at: Float64Array, mirror: boolean): void {
  const cuts: number[][] = [];
  for (let e = 0; e < at.length; e += 4) {
    const ay = at[e + 1];
    const by = at[e + 3];
    if (ay === by) continue;
    const down = by > ay;
    const last = Math.min(rows - 1, Math.ceil(((down ? by : ay) - y) * FINE - 0.5) - 1);
    for (let j = Math.max(0, Math.ceil(((down ? ay : by) - y) * FINE - 0.5)); j <= last; j++) {
      const cx = at[e] + ((at[e + 2] - at[e]) * (y + (j + 0.5) / FINE - ay)) / (by - ay);
      (cuts[j] ??= []).push(((mirror ? 100 - cx : cx) - x) * FINE - 0.5, down ? 1 : -1);
    }
  }
  for (let j = 0; j < rows; j++) {
    const row = cuts[j];
    if (!row) continue;
    // 交わる所を左から並べる（数は少ない）
    for (let a = 2; a < row.length; a += 2) {
      for (let b = a; b > 0 && row[b] < row[b - 2]; b -= 2) {
        const [cx, way] = [row[b], row[b + 1]];
        row[b] = row[b - 2];
        row[b + 1] = row[b - 1];
        row[b - 2] = cx;
        row[b - 1] = way;
      }
    }
    let turn = 0;
    for (let k = 0; k + 2 < row.length; k += 2) {
      turn += row[k + 1];
      if (!turn) continue;
      const from = Math.max(0, Math.ceil(row[k]));
      const to = Math.min(cols - 1, Math.floor(row[k + 2]));
      if (to >= from) out.fill(1, j * cols + from, j * cols + to + 1);
    }
  }
}
/** 辺に沿って、ペンの丸で塗る */
function stroke(out: Uint8Array, { x, y, cols, rows }: Area, at: Float64Array, [hx, hy]: readonly [number, number], mirror: boolean): void {
  for (let e = 0; e < at.length; e += 4) {
    const ax = mirror ? 100 - at[e] : at[e];
    const bx = mirror ? 100 - at[e + 2] : at[e + 2];
    const ay = at[e + 1];
    const by = at[e + 3];
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - hx - x) * FINE - 0.5));
    const i1 = Math.min(cols - 1, Math.floor((Math.max(ax, bx) + hx - x) * FINE - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by) - hy - y) * FINE - 0.5));
    const j1 = Math.min(rows - 1, Math.floor((Math.max(ay, by) + hy - y) * FINE - 0.5));
    // ペンの丸を半径 1 に直して、辺までの距離を見る
    const ux = (bx - ax) / hx;
    const uy = (by - ay) / hy;
    const len = ux * ux + uy * uy;
    for (let j = j0; j <= j1; j++) {
      const py = (y + (j + 0.5) / FINE - ay) / hy;
      for (let i = i0; i <= i1; i++) {
        if (out[j * cols + i]) continue;
        const px = (x + (i + 0.5) / FINE - ax) / hx;
        const t = len ? Math.max(0, Math.min(1, (px * ux + py * uy) / len)) : 0;
        const ex = px - t * ux;
        const ey = py - t * uy;
        if (ex * ex + ey * ey <= 1) out[j * cols + i] = 1;
      }
    }
  }
}

export function ink(shapes: Traced, area: Area, mirror = false): Uint8Array {
  const out = new Uint8Array(area.cols * area.rows);
  for (const { fill, pen, at } of shapes) {
    if (fill) pour(out, area, at, mirror);
    if (pen[0]) stroke(out, area, at, pen, mirror);
  }
  return out;
}
