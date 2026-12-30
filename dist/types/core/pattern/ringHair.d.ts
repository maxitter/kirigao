/**
 * 役割: 輪になったかぶり物（王冠）の中から、髪が上へ出ているかを、形から測る（純粋な計算）。
 *   出ていれば、輪の奥のふちは髪のうしろ（髪は輪の中を通る）。奥のふちを髪の手前に描くと、かぶらずに、頭の前へ貼ったように見える
 *   出ていなければ、奥のふちは髪の手前のまま（輪の中に、髪を小さな切れはしでのぞかせない）
 * 入出力: throughRing(rim, hair) → 出ているか。rim = 奥のふちの紙・hair = 髪の紙（どちらも [図形, 枠への行列]）
 */
import { type Placed } from './seatLine.ts';
export declare function throughRing(rim: Placed, hair: readonly Placed[]): boolean;
