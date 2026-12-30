/**
 * 役割: 舞台の寄りの計算（純粋な関数）。見せたい所（focus）へ寄るが、頭のいちばん上（髪・帽子）を舞台の外へ出さず、体の紙の下のはしも見せない。
 * 入出力: aimAt(focus, headTop, { width, height }) → { unit, x, y }
 *   focus: [cx, cy, zoom]（100×100 の枠の座標と倍率）/ headTop: 頭のいちばん上の y（枠の座標）
 *   unit: 枠の 1 単位の px / x・y: 枠の原点（0,0）を置く、舞台の左上からの px
 *   maxUnit({ width, height }) → いちばん寄ったときの unit（この大きさで描いておけば、寄ってもぼけない）
 */
export interface Room {
  width: number;
  height: number;
}
/** 頭の上のあき */
const AIR = 16;
/** 舞台の下に、いつも少なくともここまでは見せる / ここより下は見せない（枠の座標。100 が枠の下端・130 が紙の下のはし） */
const FLOOR = 86;
const FOOT = 124;
const MAX_ZOOM = 1.26;
/** 縦に長い舞台で、頭の上を空けすぎない（頭の上から FOOT までで、舞台の高さのこの割合は使う） */
const FILL = 0.82;

const sizeOf = ({ width, height }: Room) => Math.max(60, Math.min(width * 1.08, height * 1.22));
export const maxUnit = (room: Room): number => Math.max((sizeOf(room) * MAX_ZOOM) / 100, room.width / 98);

export function aimAt([cx, cy, zoom]: readonly [number, number, number], headTop: number, room: Room) {
  const { width, height } = room;
  const open = Math.max(1, height - AIR);
  const tall = Math.min((height * FILL) / (FOOT - headTop), width / 98);
  const wish = Math.max((sizeOf(room) * zoom) / 100, tall);
  const low = Math.min(FOOT, Math.max(FLOOR, cy + open / 2 / wish));
  const unit = Math.min(wish, open / Math.max(1, low - headTop));
  const y = Math.max(AIR + open / 2 - cy * unit, height - FOOT * unit, AIR - headTop * unit);
  return { unit, x: width / 2 - cx * unit, y };
}
