// 役割: 雲のふちの髪（アフロ・パーマ）の、まっすぐな辺と反例の形（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { sym } from '../../../src/core/geom.ts';

/** パス（M・L・A・Z だけ）の、つなぎ目の点（M・L・A の 行き先） */
/** パスの まっすぐな辺（L の辺と、閉じる辺）を、はじめと終わりの点の組で返す。close は 閉じる辺か */
export const straightsOf = (d) => {
  const out = [];
  let [cur, start] = [[0, 0], [0, 0]];
  for (const [, op, rest] of d.matchAll(/([MLAZ])([^MLAZ]*)/g)) {
    const n = rest.trim().split(/[ ,]+/).filter(Boolean).map(Number);
    if (op === 'M') [cur, start] = [[n[0], n[1]], [n[0], n[1]]];
    else if (op === 'L') {
      out.push({ a: cur, b: [n[0], n[1]], close: false });
      cur = [n[0], n[1]];
    } else if (op === 'A') cur = [n[5], n[6]];
    else out.push({ a: cur, b: start, close: true });
  }
  return out;
};
/** 紙の 下の まっすぐな辺（L の辺。L が無い紙は 閉じる辺）。雲のふちの髪では、顔・帽子の うしろに かくす辺 */
export const lowStraights = (d) => {
  const all = straightsOf(d);
  return all.some((e) => !e.close) ? all.filter((e) => !e.close) : all;
};
/** 反例の小道具: ぐるりと 1周の雲（山 n 個。中心・山のてっぺんの半径・山の高さ。turn = 0.5 で 山を半分ずらす）。直す前のアフロの形 */
export const fullCloud = (cx, cy, rx, ry, n, h, turn = 0) => {
  const r2 = (v) => Math.round(v * 100) / 100;
  const valley = (k) => {
    const a = -Math.PI / 2 + ((2 * (k + turn) - 1) * Math.PI) / n;
    return [cx + (rx - h) * Math.cos(a), cy + (ry - h) * Math.sin(a)];
  };
  let [px, py] = valley(0);
  let d = `M${r2(px)} ${r2(py)}`;
  for (let k = 1; k <= n; k++) {
    const [x, y] = valley(k);
    const half = Math.hypot(x - px, y - py) / 2;
    d += ` A${r2((half * half + h * h) / (2 * h))} ${r2((half * half + h * h) / (2 * h))} 0 0 1 ${r2(x)} ${r2(y)}`;
    [px, py] = [x, y];
  }
  return `${d} Z`;
};
export const FULL_CLOUDS = [fullCloud(50, 38.5, 37.5, 31.5, 16, 3.6), fullCloud(50, 38.3, 33.2, 27.5, 16, 3.4, 0.5)];
/** うしろ髪の紙（2枚）の形だけを、ぐるりと 1周の雲に置きかえた絵（色・紙の描き方は そのまま） */
export const fullCloudHair = (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: g.shapes.map((sh, i) => ({ ...sh, d: FULL_CLOUDS[i] })) } : g)) });
/**
 * 反例の小道具: 耳の まん中より下で終わる雲（ひとつ前の形。終わりの谷が 高さ 58.3・終わりの点が 高さ 57.4）。
 *   耳の下のはしより上で終わるが、あごの細い輪郭では、耳たぶと ほおの すき間から 髪が のぞく
 */
export const LOW_CLOUDS = [
  'M32.9 57.4 A6.95 6.95 0 0 1 26.12 58.3 A6.54 6.54 0 0 1 18.72 49.26 A6 6 0 0 1 16.1 38.57 A6 6 0 0 1 18.66 27.87 A6.53 6.53 0 0 1 26 18.8 A7.28 7.28 0 0 1 37.01 12.73 A7.82 7.82 0 0 1 50 10.6 A7.82 7.82 0 0 1 62.99 12.73 A7.28 7.28 0 0 1 74 18.8 A6.53 6.53 0 0 1 81.34 27.87 A6 6 0 0 1 83.9 38.57 A6 6 0 0 1 81.28 49.26 A6.54 6.54 0 0 1 73.88 58.3 A6.95 6.95 0 0 1 67.1 57.4 Z',
  'M33.54 58.39 A5.83 5.83 0 0 1 25.28 51.76 A5.22 5.22 0 0 1 20.79 43.07 A4.96 4.96 0 0 1 20.76 33.65 A5.21 5.21 0 0 1 25.2 24.94 A5.82 5.82 0 0 1 33.42 18.27 A6.43 6.43 0 0 1 44.18 14.66 A6.69 6.69 0 0 1 55.82 14.66 A6.43 6.43 0 0 1 66.58 18.27 A5.82 5.82 0 0 1 74.8 24.94 A5.21 5.21 0 0 1 79.24 33.65 A4.96 4.96 0 0 1 79.21 43.07 A5.22 5.22 0 0 1 74.72 51.76 A5.83 5.83 0 0 1 66.46 58.39 Z',
];
/**
 * 反例の小道具: 耳の横から すぐ細くなる 頭の紙（輪郭を直す前の たまご・ほっそり・逆三角。耳たぶと ほおの間に V の すき間が あく）に置きかえる。
 *   いまの輪郭は すき間が あかない（shape.test.mjs の 輪郭②）ので、すき間から のぞく髪の反例は、この頭で組む
 */
export const THIN_JAWS = { 1: 'C75 62 61 78 50 78', 2: 'C74 58 58.5 80 50 80', 6: 'C74.6 59 62 73 53.4 78.6 C52 79.6 51 80 50 80' };
export const thinHead = (art, shape) => {
  const d = sym(`M50 22 C63.8 22 75 33.6 75 48 ${THIN_JAWS[shape]}`);
  return { ...art, head: d, groups: art.groups.map((g) => (g.key === 'head' ? { ...g, shapes: g.shapes.map((sh) => ({ ...sh, d })) } : g)) };
};
export const lowCloudHair = (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: g.shapes.map((sh, i) => ({ ...sh, d: LOW_CLOUDS[i] })) } : g)) });
