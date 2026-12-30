// 役割: 紙のふちの点の列・頭のふち・重なる面積（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { pathPoints } from '../../../src/core/geom.ts';
import { frontFlow } from '../../../src/core/hairFlow.ts';

export const [H, D] = ['#674835', '#54392a'];
export const loopsOf = (d) => pathPoints(d, 24);
/** 高さ y での、紙の いちばん右の x（紙が 無ければ -Infinity） */
export const rightAt = (d, y) => Math.max(-Infinity, ...loopsOf(d).flatMap((pts) => pts.flatMap(([ax, ay], i) => {
  const [bx, by] = pts[(i + 1) % pts.length];
  return ay !== by && Math.min(ay, by) <= y && y < Math.max(ay, by) ? [ax + ((bx - ax) * (y - ay)) / (by - ay)] : [];
})));
/** 点が 紙の中か（回った数で 見る。重なった所が 抜けていれば 外） */
export const inside = (loops, x, y) => {
  let turns = 0;
  for (const pts of loops) pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    const cross = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    if (ay <= y && by > y && cross > 0) turns++;
    if (ay > y && by <= y && cross < 0) turns--;
  });
  return turns !== 0;
};
/** 条件に合う 升目（0.25 きざみ・右半分）の 面積 */
export const areaOf = (hit, [y0, y1]) => { let n = 0; for (let y = y0; y < y1; y += 0.25) for (let x = 50.1; x < 100; x += 0.25) if (hit(x, y)) n++; return n / 16; };
export const HEAD_EDGE = 'M50 16.5 C67 16.5 79.5 28 79.2 43 L50 43 Z';
/** 前髪の横と うしろ髪を つなぐ紙（hairFlow.ts の join） */
export const joinOf = (k, shape = 0) => frontFlow(3, H, D, true, k, false, 0, shape).free.find((s) => s.d.startsWith('M79.2 36'));
