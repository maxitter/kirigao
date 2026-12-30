/**
 * 役割: 巻き毛の髪型（パーマ・ソバージュ）と、紙に刷るうず
 * 入出力: CURLY … 髪型の番号 → 紙を作る関数（style.ts の Styles）。座標は髪の座標 / whorl(x, y, r, turn) → うず1つのパス（アフロも使う）
 */
import { dot, flat, line, oval, soft, type Pt, type Shape } from '../geom.ts';
import { pair, sheet } from './strands.ts';
import type { Styles } from './style.ts';

/** 巻き毛のうず1つ: 紙に刷った線（前髪のくるくるとそろえる）。turn = 巻く向き */
export const whorl = (x: number, y: number, r: number, turn: 1 | -1): string => {
  const p = (k: number, a: number) => `${Math.round((x + turn * r * k * Math.cos(a)) * 100) / 100} ${Math.round((y + 0.853 * r * k * Math.sin(a)) * 100) / 100}`;
  return `M${p(0.62, -0.5)} Q${p(0.8, -1.4)} ${p(0.6, -2.2)} Q${p(0.75, -3.4)} ${p(0.5, -4.2)} Q${p(0.4, -5.2)} ${p(0.16, -5.6)}`;
};
/** パーマの巻き毛 [x, y, rx, ry, かたむき, 色]: 大きさと向きをふぞろいに（同じ丸を並べない。花輪・ちぎりパンに見える）。下から上へ重ねる */
const PERM: readonly (readonly [number, number, number, number, number, 0 | 1])[] = [
  [75.4, 49.4, 7.4, 6.6, 0, 0], [24.4, 48.8, 7.8, 7, 0, 1], [78.4, 39.6, 7.6, 6.6, 20, 1], [21.4, 38.6, 6.8, 6.2, -10, 0], [74.2, 28.6, 6.8, 6.2, 35, 0], [25.8, 28.4, 8.2, 6.8, -35, 1],
  [66.8, 20, 8.2, 6.6, 25, 1], [35, 20, 7.4, 6.2, -25, 0], [56.6, 15.4, 6.6, 5.8, 10, 0], [45.4, 15.4, 7.8, 6, -8, 1],
];
/**
 * パーマ: 丸く切った紙を、頭のまわりに下から上へ重ねる（1枚ずつ影が付く）。
 *   いちばん下の紙は、耳の上半分の横まで（紙の下のはしは枠の座標で高さ 53.9＝耳のまん中 52.9 のすぐ下。そこは耳の紙のうしろで、耳の外に見えるのは高さ 53.6 まで。耳を描かないヘッドホンでは 53.9 まで見える。すき間のできる高さ 54.4 には届かない）。耳の下・ほおの横には紙を置かない
 *   （耳の下に丸い紙を置くと、見える大きさが輪郭で変わる: あごの細い輪郭では丸い毛束・ふつうの輪郭ではほおに沿う細い三日月・大きい耳ではほかの髪からはなれた切れはし）
 */
function perm(c: string, alt: string): Shape[] {
  return [
    ...PERM.map(([x, y, rx, ry, rot, tone]) => oval(x, y, rx, ry, tone ? alt : c, rot)),
    ...[1, 0].map((tone) => flat(line(PERM.filter((p) => p[5] !== tone).map(([x, y, rx], i) => whorl(x, y, rx * 0.78, i % 2 ? 1 : -1)).join(' '), tone ? alt : c, 1))),
  ];
}

/** 細かく波うつふち（ソバージュ）: 点 a から点 b まで、内と外へ交互に amp だけずらした点の列（はしの点 b はふくまない）。via を渡すと、via へ引かれる弧に沿い、波ははじめの4つでだんだん大きくなる（頭の丸みから、角を作らずに波へ入る） */
function crimp([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], n: number, amp: number, via?: readonly [number, number]): Pt[] {
  const len = Math.hypot(bx - ax, by - ay);
  const [nx, ny] = [(by - ay) / len, -(bx - ax) / len];
  if (via) {
    return Array.from({ length: n }, (_, k): Pt => {
      const t = k / n;
      const off = (k % 2 ? 1 : -1) * amp * Math.min(1, (k * k) / 12);
      return [(1 - t) ** 2 * ax + 2 * t * (1 - t) * via[0] + t * t * bx + nx * off, (1 - t) ** 2 * ay + 2 * t * (1 - t) * via[1] + t * t * by + ny * off];
    });
  }
  return Array.from({ length: n }, (_, k): Pt => {
    const off = k === 0 ? 0 : k % 2 ? amp : -amp;
    return [ax + ((bx - ax) * k) / n + nx * off, ay + ((by - ay) * k) / n + ny * off];
  });
}

/** 巻き毛の髪型: パーマ・ソバージュ */
export const CURLY: Styles = {
  // 奥の丸い紙（丸い紙どうしのすき間をふさぐ）は、顔と丸い紙のうしろにおさまる大きさ（耳たぶとほおの間・耳の下にのぞかない）
  19: ({ c, deep, alt }) => ({ behind: [dot(50, 38.5, 24.6, deep), ...perm(c, alt)], over: [] }),
  // ソバージュ: 細かく波うつふちの大きなかたまりを、すそへ三角に広げて重ねる。根もとは頭の丸みの中
  35: ({ c, deep, alt }) => ({
    behind: [soft(sheet('C78.6 54 79 66 82 85 L50 85'), deep)],
    over: [
      ...pair([[67, 46], [73, 48], [79, 82.6], [76.6, 85.6], [74.4, 82.6], [71.6, 88], [69.4, 83.6], [67.4, 86.4], ...crimp([66.8, 79.6], [66, 50], 8, 0.7)], alt),
      ...pair([[70, 36], [75.6, 35], [78.2, 39.4], [79.2, 43], ...crimp([79.3, 46.6], [87.4, 84.6], 14, 0.9, [81.6, 60]), [87, 85.6], [84, 90], [81.6, 87.2], [78.6, 92.2], [76.8, 88.6], ...crimp([75.4, 82.6], [70, 46], 10, 0.8)], c),
    ],
  }),
};
