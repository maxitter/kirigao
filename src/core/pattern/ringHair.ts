/**
 * 役割: 輪になったかぶり物（王冠）の中から、髪が上へ出ているかを、形から測る（純粋な計算）。
 *   出ていれば、輪の奥のふちは髪のうしろ（髪は輪の中を通る）。奥のふちを髪の手前に描くと、かぶらずに、頭の前へ貼ったように見える
 *   出ていなければ、奥のふちは髪の手前のまま（輪の中に、髪を小さな切れはしでのぞかせない）
 * 入出力: throughRing(rim, hair) → 出ているか。rim = 奥のふちの紙・hair = 髪の紙（どちらも [図形, 枠への行列]）
 */
import { lineOf, type Placed } from './seatLine.ts';

/** 見る所: 輪のまん中から左右へ（枠の x）。はしの外にのぞく髪（横の玉・しっぽ）は、輪の外にあるので数えない */
const HALF = 6;
const XS: readonly number[] = Array.from({ length: 7 }, (_, i) => 50 + ((i - 3) / 3) * HALF);
/** 奥のふちより、これより高く出ていれば「出ている」（枠の座標） */
const OUT = 0.6;

export function throughRing(rim: Placed, hair: readonly Placed[]): boolean {
  const papers = hair.filter(([shapes]) => shapes.length > 0);
  if (!papers.length) return false;
  const top = lineOf(papers, XS, 'top');
  return lineOf([rim], XS, 'top').some((y, i) => y - top[i] > OUT);
}
