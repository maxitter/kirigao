// 役割: 髪のすそと肩の間の、小さな背景の穴（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint, regions } from '../../../src/audit/auditPaint.ts';

/** すそと 肩の間に 囲まれた 小さな 背景の穴（枠の座標。NOTCH_MIN〜NOTCH_MAX の 広さ。これより 大きい物は、束と 首の間の ふつうの すき間） */
export const [NOTCH_MIN, NOTCH_MAX, NOTCH_RES] = [0.1, 1.6, 5];
export const HEM_BOX = { x: 14, y: 56, span: 72 };
export const notches = (art) => {
  const p = paint(art, NOTCH_RES, HEM_BOX);
  return [...regions(p.top, HEM_BOX.span * NOTCH_RES, false, (id) => id < 0)].filter((g) => !g.edge).map((g) => g.area / NOTCH_RES ** 2).filter((a) => a > NOTCH_MIN && a < NOTCH_MAX);
};
/** パーカーの 服の番号 */
export const HOOD_WEAR = 5;
