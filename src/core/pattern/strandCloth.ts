/**
 * 役割: 型紙の約束 3 の決まり。服のうしろの布が、肩に下がる束の外に「細く」残るかを測る（純粋な関数）。うしろ髪・服・輪郭の番号は知らない。
 * 入出力: thinBeside(sheets, strands) → 片がわの、束の外に残る布の太さ（枠の座標。残った布に入る円の直径）。布の外のふちが、じかに背景に出ている所だけを見る。残らなければ 0
 *   sheetsOf(cloth, cover) → うしろの布と、布の手前の紙（首・肩・輪・頭）の升目 [右, 左] / strandsOf(strands, behind, area) → 布の手前に下がる髪と、布のうしろの髪（どちらも髪の座標）の升目 [右, 左]
 *   tucks(width) → その太さの布は、輪のうしろへしまうか（0 より太く、THIN より細い）
 *   HAIR_MOVE … 髪の座標 → 枠の座標（draw.ts の HAIR_T と同じ写し方。pattern-hood.test.mjs が見る）
 */
import type { Shape } from '../geom.ts';
import { areaOf, FINE, ink, trace, type Area, type Move } from './strandGrid.ts';

/** 残りのはばがこれより細い布は、切れはしに見える */
export const THIN = 1.5;
export const tucks = (width: number): boolean => width > 0 && width < THIN;
export const HAIR_MOVE: Move = [0.93 * 1.07, 1.1 * 1.06, 3.5 + 0.93 * (50 - 50 * 1.07), -9.1 + 1.1 * (50 - 50 * 1.06)];

/** これより小さいかたまり（升目の数）は、升目に直した時のくずなので数えない（0.05 × 0.05 の面積に満たない） */
const SPECK = 3;
/** つながった布1つの太さ: 中に入るいちばん大きい円の直径。THIN 以上と分かったら、そこで測り終える */
function thickness(on: Uint8Array, cols: number, cells: readonly number[]): number {
  // ふちの外の升目（布の無い所）までの、いちばん近い距離の、いちばん大きい物
  const rim = new Set<number>();
  for (const p of cells) for (const n of [p + 1, p - 1, p + cols, p - cols]) if (!on[n]) rim.add(n);
  const edge = [...rim].map((n) => [n % cols, Math.floor(n / cols)] as const);
  let best = 0;
  for (const p of cells) {
    const [x, y] = [p % cols, Math.floor(p / cols)];
    let near = Infinity;
    for (const [ex, ey] of edge) {
      near = Math.min(near, (ex - x) ** 2 + (ey - y) ** 2);
      if (near <= best) break;
    }
    best = Math.max(best, near);
    if (2 * Math.sqrt(best) - 1 >= THIN * FINE) break;
  }
  return (2 * Math.sqrt(best) - 1) / FINE;
}

/** 片がわの半分の、布と手前の紙・髪の升目 */
export interface Sheets {
  area: Area;
  whole: Uint8Array;
  front: Uint8Array;
}
export interface Strands {
  hair: Uint8Array;
  back: Uint8Array;
}
const SIDES = [false, true] as const;
export function sheetsOf(cloth: readonly Shape[], cover: readonly Shape[]): Sheets[] {
  const [area, a, b] = [areaOf(cloth), trace(cloth), trace(cover)];
  return SIDES.map((mirror) => ({ area, whole: ink(a, area, mirror), front: ink(b, area, mirror) }));
}
export function strandsOf(strands: readonly Shape[], behind: readonly Shape[], area: Area): Strands[] {
  const [a, b] = [trace(strands, HAIR_MOVE), trace(behind, HAIR_MOVE)];
  return SIDES.map((mirror) => ({ hair: ink(a, area, mirror), back: ink(b, area, mirror) }));
}

export function thinBeside({ area: { cols }, whole, front }: Sheets, { hair, back }: Strands): number {
  const seen = new Uint8Array(whole.length);
  let touch = false;
  for (let p = 0; p < whole.length; p++) {
    if (!whole[p] || front[p]) continue;
    if (hair[p]) touch = true;
    else seen[p] = 1;
  }
  // 束が布にかかっていなければ、布はいつものすがた（しまわない）
  if (!touch) return 0;
  const done = new Uint8Array(seen.length);
  let thin = 0;
  for (let p = 0; p < seen.length; p++) {
    // 布の外のふちが、背景に出ている所から始める
    if (!seen[p] || done[p] || whole[p + 1] || front[p + 1] || hair[p + 1] || back[p + 1]) continue;
    const cells = [p];
    done[p] = 1;
    for (let k = 0; k < cells.length; k++) {
      const q = cells[k];
      for (const n of [q + 1, q - 1, q + cols, q - cols]) {
        if (seen[n] && !done[n]) {
          done[n] = 1;
          cells.push(n);
        }
      }
    }
    if (cells.length < SPECK) continue;
    const t = thickness(seen, cols, cells);
    if (!tucks(t)) return t;
    thin = Math.max(thin, t);
  }
  return thin;
}
