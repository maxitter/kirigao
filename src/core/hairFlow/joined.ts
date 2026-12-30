/**
 * 役割: 横をおろしたうしろ髪と組む時の、前髪のいちばん手前の紙の並び
 * 入出力: joinedSheets(kind, panel, drop, shape, cradle) → 紙の並び（奥から手前へ）
 *   panel = うしろ髪の横の面（pattern/sideData.ts）/ drop・shape・cradle は hairFlow.ts の frontFlow と同じ
 */
import { endOf } from '../pattern/side.ts';
import type { SidePanel } from '../pattern/sideData.ts';
import { FACE_LOCK, frontLock, LOCK_TOP } from './faceLock.ts';
import { FREE } from './free.ts';
import { join } from './join.ts';
import { curtain, joinedTip, LONG_LOCK, longLockJoined } from './parted.ts';
import type { Sheet } from './sheet.ts';
import { thickSheets } from './short.ts';
import { isRim, isSide, MASH_JOINED, MASH_SIDE, SIDE, sides } from './sides.ts';
import { cradled } from './spikes.ts';

/** 横の先の紙を、組む時だけ替える前髪（その前髪だけの形。無い番号は、そのまま使う） */
const OWN: Readonly<Record<number, (sheets: Sheet[], shape: number) => Sheet[]>> = {
  // マッシュ: 横の髪の下は、つなぎの紙の中で終わる
  11: (sheets) => sheets.map((s) => (s === MASH_SIDE ? MASH_JOINED : s)),
  // アシメ・センターパート: 先は、うしろ髪の手前へ流す
  20: (sheets, shape) => sheets.map((s) => (s === LONG_LOCK ? longLockJoined(shape) : s)),
  31: (_, shape) => [...sides(47), ...curtain(joinedTip(shape))],
  // 顔まわり: 横の先は、つなぎに置きかわる
  33: (sheets) => sheets.map((s) => (s === FACE_LOCK || s === LOCK_TOP ? SIDE : s)),
};
/** つなぎの紙の手前に下ろす束を、組む時だけ足す前髪 → [前髪の下に敷く紙, 前髪の上に重ねる紙…]: 顔まわり */
const LOCKS: Readonly<Record<number, (shape: number) => readonly Sheet[]>> = { 33: frontLock };

/**
 * 横の髪（もみあげ）の影をなくして、そのすぐ上につなぎの紙を敷く。前髪の毛先はその上にのる（つなぎの紙で毛先を切らない）。
 *   横の髪の紙が無い前髪（ツーブロック）は、つなぎの紙だけ
 */
export const joinedSheets = (kind: number, panel: SidePanel | undefined, drop: number, shape: number, cradle: number): Sheet[] => {
  const sheets = cradle ? cradled(cradle) : (FREE[kind] ?? []);
  const { end } = endOf(kind);
  if (end === 'curl') return sheets;
  const own = (OWN[kind]?.(sheets, shape) ?? thickSheets(sheets)).filter((s) => !isRim(s));
  const cut = own.map((s) => isSide(s) || !!s.comb).lastIndexOf(true) + 1;
  const lock = LOCKS[kind]?.(shape) ?? [];
  return [...own.slice(0, cut).map((s): Sheet => (isSide(s) ? { ...s, lift: 0 } : s)), ...join(end, panel, drop, shape), ...lock.slice(0, 1), ...own.slice(cut), ...lock.slice(1)];
};
