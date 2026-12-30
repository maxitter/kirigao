/**
 * 役割: かぶり物の置き方の2つの大きさ（髪にのせる・頭にじかにのせる）と、その行列。
 * 入出力: HAIR_T … 髪の座標 → 枠の transform（髪のある頭にのせるかぶり物も、これで置く）
 *   bareT(lift) … 頭にじかにのせる時の、帽子の座標 → 枠の transform（lift = 上げる量。枠の座標）
 *   HEAD_M・HAIR_M・BARE_M … 頭・髪・じかにのせる帽子の座標 → 枠の行列 [a, b, c, d, e, f]
 */
import { HEAD_T } from '../base.ts';
import { matOf } from '../bounds.ts';

/** 髪は頭より少し大きく（ふくらみを出す） */
export const HAIR_T = `${HEAD_T} translate(50 50) scale(1.07 1.06) translate(-50 -50)`;
/** 髪の面が無い頭で、髪かざりを置く座標: 耳の高さ（y 56）を中心に、髪の山（てっぺん 16.5・はば 29.2）を、頭の山（てっぺん 22・はば 25）に縮める */
const BARE_T = `${HEAD_T} translate(50 56) scale(0.856 0.861) translate(-50 -56)`;
/** 頭にじかにのせるかぶり物の置き方。上げる量（hats.ts の bareLift。枠の座標）があれば、その分上へ */
const bareTs = new Map<number, string>();
export function bareT(lift: number | undefined): string {
  if (!lift) return BARE_T;
  let made = bareTs.get(lift);
  if (!made) bareTs.set(lift, (made = `translate(0 ${-lift}) ${BARE_T}`));
  return made;
}
export const [HEAD_M, HAIR_M, BARE_M] = [HEAD_T, HAIR_T, BARE_T].map((t) => matOf(t) as readonly number[]);
