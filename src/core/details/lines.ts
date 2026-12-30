/**
 * 役割: しわ（ほうれい線・目じり・おでこ・目の下）の形。
 * 入出力: lines(kind, shade, L) → Shape[]（顔の上にそのまま描く。絶対座標。L = 目・鼻・口の位置）/ LINE_NAMES（並びは番号と同じ）
 */
import { line, mix, type Shape } from '../geom.ts';
import { INK } from '../palette.ts';
import { r2 } from './round.ts';
import type { Spots } from './spots.ts';

export const LINE_NAMES = ['なし', 'ほうれい線', '目じり', 'おでこ', '目の下', 'ほうれい線と目じり'] as const;

export function lines(kind: number, shade: string, L: Spots): Shape[] {
  if (!kind) return [];
  const c = mix(shade, INK, 0.3);
  /** 左右に同じ線を引く。right = 顔の中心から横の長さで書いた線の列 [x0, y0, 曲げる点 x, y, x1, y1] */
  const both = (right: readonly (readonly number[])[]) =>
    line([1, -1].flatMap((s) => right.map(([x0, y0, cx, cy, x1, y1]) => `M${r2(50 + s * x0)} ${r2(y0)} Q${r2(50 + s * cx)} ${r2(cy)} ${r2(50 + s * x1)} ${r2(y1)}`)).join(' '), c, 0.6);
  // ほうれい線: 小鼻のわきから、口の外へななめに下りる（口をかこむかっこにしない）
  const smile = [5.2, L.noseY + 0.6, 7.6, L.noseY + 2, 9, L.noseY + 5.4];
  // 目じり: 目のすぐ横から、3本が扇形に広がる
  const [x, y] = [L.eyeDx + 4.2, L.eyeY];
  const feet = [
    [x, y - 0.9, x + 1.1, y - 1.2, x + 2, y - 1.9],
    [x + 0.4, y + 0.2, x + 1.4, y + 0.2, x + 2.4, y + 0.1],
    [x, y + 1.3, x + 1.1, y + 1.6, x + 2, y + 2.2],
  ];
  switch (kind) {
    case 1:
      return [both([smile])];
    case 2:
      return [both(feet)];
    case 3:
      return [line(`M44.4 ${r2(L.eyeY - 14.6)} Q50 ${r2(L.eyeY - 15.7)} 55.6 ${r2(L.eyeY - 14.6)} M45.8 ${r2(L.eyeY - 12.2)} Q50 ${r2(L.eyeY - 13)} 54.2 ${r2(L.eyeY - 12.2)}`, c, 0.7)];
    case 4:
      // 目の下: 目のすぐ下にそう細い線。目がしらの側から始まる
      return [both([[L.eyeDx - 3.1, y + 3.3, L.eyeDx - 0.6, y + 5.1, L.eyeDx + 2.2, y + 4]])];
    case 5:
      return [both([smile, ...feet])];
    default:
      return [];
  }
}
