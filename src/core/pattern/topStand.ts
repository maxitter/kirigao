/**
 * 役割: 型紙の約束 2 の決まり。前髪の「立つ毛」を、頭の上の玉のある範囲に置かない（純粋な関数）。うしろ髪の番号は知らない。
 *   前髪は、立つ毛の置き場所を自分で持つ（hairFront.ts の STAND_ROWS・TUFTS）。うしろ髪は、玉のある範囲 [左, 右] だけを渡す
 * 入出力: rowFor(front, ranges) → 立つ毛の並びの番号（0 = いつもの並び）。並びの中の「台」（毛先を立てない所）に、玉が1つずつ収まる並びのうち、台がいちばんせまい物
 *   bedsOf(row) → その並びの台の範囲 [左, 右] の列
 *   tuftTurn(front, ranges) → はね毛を頭の丸みに沿って横へ回す角度（度。0 = いつもの場所。はね毛が玉の範囲にかかる時だけ回す）
 *   collides(range, ranges) → 範囲が、どれかの玉の範囲にかかるか
 */
import { pathPoints } from '../geom.ts';
import { STAND_ROWS, TUFTS, type SpikeRow } from '../hairFront.ts';

type Range = readonly [number, number];
export const bedsOf = ({ tips, dips }: SpikeRow): Range[] => tips.flatMap((tip, i): Range[] => (typeof tip === 'number' ? [[dips[i - 1][0], dips[i][0]]] : []));
const holds = ([l, r]: Range, [a, b]: Range) => l <= a && b <= r;
export const collides = ([a, b]: Range, ranges: readonly Range[]): boolean => ranges.some(([l, r]) => a < r && l < b);

export function rowFor(front: number, ranges: readonly Range[]): number {
  if (!ranges.length) return 0;
  let [best, width] = [0, Infinity];
  for (const [id, row] of Object.entries(STAND_ROWS[front] ?? {})) {
    const beds = bedsOf(row);
    if (beds.length !== ranges.length || !ranges.every((r) => beds.some((bed) => holds(bed, r)))) continue;
    const w = beds.reduce((sum, [l, r]) => sum + r - l, 0);
    if (w < width) [best, width] = [Number(id), w];
  }
  return best;
}

export function tuftTurn(front: number, ranges: readonly Range[]): number {
  const tuft = TUFTS[front];
  if (!tuft || !ranges.length) return 0;
  const xs = pathPoints(tuft.d).flatMap((l) => l.map(([x]) => x));
  return collides([Math.min(...xs), Math.max(...xs)], ranges) ? tuft.turn : 0;
}
