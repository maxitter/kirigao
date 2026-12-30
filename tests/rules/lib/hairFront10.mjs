// 役割: 前髪の見え方の測り方と、直す前の形（FRONT10）（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';

export const FRONT10_RES = 8;
export const FRONT10_art = (front, more = {}) => faceArt({ ...BASE, front, back: 0, brow: 0, ...more });
export const FRONT10_isHair = (key) => (key ?? '').startsWith('hair');
/** 前髪の 毛先の層を、渡した 図形だけに する（反例の小道具。髪の座標。横の髪の 3 枚は 残す） */
export const FRONT10_with = (front, ...paths) => { const art = FRONT10_art(front); return { ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes: [...g.shapes.slice(0, 3), ...paths.map((d) => ({ k: 'p', d, f: '#333333' }))] } : g)) }; };
/** 直す前の センターパート・アシメ の 土台（髪の座標）を、横の髪だけを 残した となりの前髪に 入れかえた 絵 */
export const FRONT10_was = (host, d) => { const art = FRONT10_art(host); return { ...art, groups: art.groups.map((g) => (g.key === 'hairFill' || g.key === 'hairFront' ? { ...g, shapes: [{ ...g.shapes[0], d }] } : g.key === 'hairFrontFlow' || g.key === 'hairFrontFree' ? { ...g, mask: undefined, shapes: g.key === 'hairFrontFree' ? g.shapes.slice(0, 3) : [] } : g)) }; };
export const FRONT10_WAS31 = 'M50 16.5C67 16.5 79.5 28 79.2 43C79 45.6 77.8 47.8 76 48.8C75 48.6 74.2 48 73.4 47C71 44.6 66.5 42.4 62.5 39.8C58.5 37 52.6 33 50 25.8C47.4 33 41.5 37 37.5 39.8C33.5 42.4 29 44.6 26.6 47C25.8 48 25 48.6 24 48.8C22.2 47.8 21 45.6 20.8 43C20.5 28 33 16.5 50 16.5Z';
export const FRONT10_WAS20 = 'M50 16.5 C67 16.5 79.5 28 79.2 43 C79.1 45.2 78 47.4 76.2 49.2 C75 49.2 74.3 48.4 74 47 C72.4 51 66.4 50.6 62.4 47.2 C56 41 44 37 35.6 34 C31.6 36 28 40 27.2 43.6 C27 46 25.6 48 23.8 49.2C22 47.4 20.9 45.2 20.8 43C20.5 28 33 16.5 50 16.5Z';
/** 前髪（hairF…）の、x 列の 下のふち（枠の座標。目の下の 高さ 60 から 上へ）*/
export const FRONT10_hem = (p, x) => {
  let y = 60 * FRONT10_RES;
  while (y > 0 && !(p.keys[p.top[y * p.size + Math.round(x * FRONT10_RES)]] ?? '').startsWith('hairF')) y--;
  return y / FRONT10_RES;
};
/** 前髪が、層 keys の 紙（目・まゆ）に かかる 面積。inside = 顔の まん中から この 距離までだけ 見る */
export const FRONT10_over = (art, keys, inside = 50) => {
  const p = paint(art, FRONT10_RES);
  let n = 0;
  p.keys.forEach((key, i) => {
    if (!keys.includes(key)) return;
    p.masks[i].forEach((on, q) => { if (on && Math.abs((q % p.size) / FRONT10_RES - 50) <= inside && (p.keys[p.top[q]] ?? '').startsWith('hairF')) n++; });
  });
  return n / FRONT10_RES ** 2;
};
export const FRONT10_EYES = ['eyeR', 'eyeL'];
