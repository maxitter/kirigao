/**
 * 役割: ほっぺ（ほんのり・しっかり・よこなが・ななめ線・そばかす）の形。
 * 入出力: cheek(kind, blush, eyeY) → Shape[]（顔の上にそのまま描く。絶対座標）/ CHEEK_NAMES（並びは番号と同じ）
 */
import { fill, line, mix, oval, type Shape } from '../geom.ts';
import { INK, isLight } from '../palette.ts';
import { r2 } from './round.ts';

export const CHEEK_NAMES = ['なし', 'ほんのり', 'しっかり', 'よこなが', 'ななめ線', 'そばかす', 'そばかすとほっぺ'] as const;

/** ほっぺの中心（顔の中心から横へ）。あごの細い輪郭（ほっそり・逆三角）でも、目の高さがまん中なら、丸が顔のふちで切れない */
const CHEEK_DX = 15.4;
/** そばかすの点（右半分）: [顔の中心から横, ほおの中心から縦, 半径] */
const FRECKLES = [[2.3, -1.4, 0.32], [10.6, -1.6, 0.4], [12.6, 0.2, 0.55], [14.6, -2, 0.36], [16.2, -0.4, 0.58], [18.3, -1.9, 0.42], [19.4, 0.3, 0.34]] as const;
/** 点1つのパス（1つのパスにいくつも並べる用） */
const spot = (x: number, y: number, r: number) => `M${r2(x - r)} ${r2(y)} A${r} ${r} 0 1 0 ${r2(x + r)} ${r2(y)} A${r} ${r} 0 1 0 ${r2(x - r)} ${r2(y)} Z`;

export function cheek(kind: number, blush: string, eyeY: number): Shape[] {
  if (!kind) return [];
  const y = eyeY + 6.8;
  const pair = (make: (x: number) => Shape[]) => [...make(50 - CHEEK_DX), ...make(50 + CHEEK_DX)];
  /** 丸いほっぺ。頭の縦横比でたてにのびる分、よこ長にして、画面で少しだけよこ長の丸にする */
  const blob = (x: number, o: number) => oval(x, y, 3.8, 3, blush, 0, o);
  // そばかす: 小さな点を、大小まぜて両ほおと鼻の上に散らす（同じ大きさの点を3つ並べると、顔やボタンに見える）。点は1つのパスにまとめる。色は、その肌のほっぺの色を墨で沈めた色（どの肌でも、肌より暗い点になる）
  const freckles = () => [fill(FRECKLES.map(([dx, dy, r]) => [spot(50 + dx, y + dy, r), spot(50 - dx, y + dy + 0.3, r)].join(' ')).join(' ') + spot(49.8, y - 1.9, 0.38), mix(blush, INK, isLight(blush) ? 0.4 : 0.6), 0.85)];
  switch (kind) {
    case 1:
      return pair((x) => [blob(x, 0.36)]);
    case 2:
      return pair((x) => [blob(x, 0.56)]);
    case 3:
      return pair((x) => [oval(x, y, 4.3, 2.3, blush, 0, 0.46)]);
    case 4:
      return pair((x) => [line([-2.2, 0, 2.2].map((d) => `M${x + d - 0.7} ${y + 1.5} L${x + d + 0.7} ${y - 1.5}`).join(' '), blush, 1.1, 0.85)]);
    case 5:
      return freckles();
    case 6:
      return [...pair((x) => [blob(x, 0.36)]), ...freckles()];
    default:
      return [];
  }
}
