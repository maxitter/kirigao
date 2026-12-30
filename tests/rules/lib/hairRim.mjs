// 役割: かぶり物のふちの測り方（決まり D〜H）と、見る組（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { FRONT_NAMES } from '../../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../../src/core/hats.ts';
import { RES } from './hairBase.mjs';

export const HAT8_SEEN = [[0, 0], [6, 4], [3, 2]];
export const HAT8_art = (hat, front, back = 0, shape = 0, more = {}) => faceArt({ ...BASE, hat, front, back, shape, ...more });
export const HAT8_at = (hat, front, back, shape) => `${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back} × 輪郭 ${shape}`;
/** 絵の かぶり物の すぐ下に、枠の座標の 図形を 1 つ足す（反例の小道具） */
export const HAT8_plus = (art, key, d, f = '#30302c') => ({ ...art, groups: art.groups.flatMap((g) => (g.key === 'hat' ? [{ key, shapes: [{ k: 'p', d, f }] }, g] : [g])) });
/** 全部の組で 測って、破る組の 列を 返す */
export const HAT8_sweep = (hats, fronts, fault) => {
  const bad = [];
  for (const [back, shape] of HAT8_SEEN) for (const hat of hats) for (const front of fronts) {
    const why = fault(HAT8_art(hat, front, back, shape), front);
    if (why) bad.push(`${HAT8_at(hat, front, back, shape)}: ${why}`);
  }
  return bad;
};
/** 王冠の 下のふちの 高さ（まん中。枠の座標） */
export const HAT8_rim = (art) => {
  const p = paint(art, RES);
  let y = 56 * RES;
  while (p.keys[p.top[y * p.size + 50 * RES]] !== 'hat') y--;
  return (y + 1) / RES;
};
/** 1 枚の図形ごとに 分けた絵（重なりの つぎ目・色を 図形ごとに 見る） */
export const HAT8_split = (art) => ({ ...art, groups: art.groups.flatMap((g) => g.shapes.map((sh) => ({ ...g, shapes: [sh], lift: sh.lift ?? g.lift }))) });
