/**
 * 役割: ひげの形を作る道具（点・毛束の型、左右対称のパス、毛束のパス、毛束の重なりの直し、閉じた形の内外）。
 * 入出力: twin(右半分の点の列, cx) → 左右対称の閉じたパス / locks(毛束の列, cx) → 毛束の1つのパス / tuck(直す毛束, 手前の毛束) → 直した毛束 /
 *   smooth(t)・within(形, x, y) / 型 Dot・Dot2・Lock・Beard（beard() の戻り値）
 */
import { blob, pathPoints, type Pt, type Shape } from '../geom.ts';
import { r1 } from './round.ts';

/** ひげの点: [顔の中心からの横の距離, 高さ, 1 なら角] */
export type Dot = readonly [number, number] | readonly [number, number, 1];
/** 右半分の点の列（上の中心 → 右 → 下の中心）を、左右対称の閉じたパスにする。cx = 中心の x */
export const twin = (right: readonly Dot[], cx = 50): string => {
  const at = ([x, y, c]: Dot, side: 1 | -1): Pt => (c ? [cx + side * x, y, 1] : [cx + side * x, y]);
  const inner = right.slice(right[0][0] === 0 ? 1 : 0, right[right.length - 1][0] === 0 ? -1 : undefined);
  return blob([...right.map((p) => at(p, 1)), ...inner.reverse().map((p) => at(p, -1))]);
};
/** 毛束1本: 通り道の 3点（中心からの横の距離・高さ。根もと・まん中・先）と太さ */
export type Lock = readonly [spine: readonly [Dot2, Dot2, Dot2], w: number];
export type Dot2 = readonly [number, number];
/** 毛束の太さ: 根もと（とがる。平らに切ると板・杭に見える）→ いちばん太い所（t = 0.4）→ 先、の割合。髪の毛束（geom.ts の ribbon）と似た形を、少ない点で描く（ひげは小さく、毛束が多い。データを軽くする） */
const LOCK_WIDTH = [
  [0.16, 0.5],
  [0.4, 1],
  [0.7, 0.5],
] as const;
const DECIMAL = /-?\d+\.\d+/g;
/** 毛束の列を、左右に置いて1つのパスにする（図形を増やさない）。まん中の毛束（横の距離がどれも 0）は1本だけ */
export const locks = (list: readonly Lock[], cx = 50): string =>
  list
    .flatMap(([[a, b, z], w]) =>
      (a[0] === 0 && b[0] === 0 && z[0] === 0 ? [1] : [1, -1]).map((side) => {
        // 3点を通る 2次の曲線（引っぱる点 q）。左右へ太さの半分ずつはなす
        const q = [2 * b[0] - (a[0] + z[0]) / 2, 2 * b[1] - (a[1] + z[1]) / 2];
        const edge = (dir: number): Pt[] =>
          LOCK_WIDTH.map(([t, k]): Pt => {
            const u = 1 - t;
            const [dx, dy] = [0, 1].map((n) => u * (q[n] - a[n]) + t * (z[n] - q[n]));
            const off = (dir * k * w) / 2 / (Math.hypot(dx, dy) || 1);
            const x = cx + side * (u * u * a[0] + 2 * u * t * q[0] + t * t * z[0] - dy * off);
            const y = u * u * a[1] + 2 * u * t * q[1] + t * t * z[1] + dx * off;
            return [x, y];
          });
        return blob([[cx + side * a[0], a[1], 1], ...edge(1), [cx + side * z[0], z[1], 1], ...edge(-1).reverse()]);
      }),
    )
    .join('')
    .replace(DECIMAL, (v) => String(r1(+v)));
/** 交わったあとに出ている先が、毛束の長さの SPUR より短ければ、先だけ出たとげと見る。SPUR_LONG より長い先は、裏で終わらせずに交わる手前で終わらせる（手前の毛束の細い先ではかくせない）。同じ色どうしは、いつも手前で終わらせる（重なると1つの Y の字につながる） */
const SPUR = 0.6;
const SPUR_LONG = 0.2;
/**
 * ほかの毛束の裏を通りぬけて、先だけ反対側に出る毛束を、裏か手前で終わらせる（先が小さなとげに見える）。
 *   list = 直す毛束 / over = 手前の毛束（同じ色どうしは、出ている先の短い方を直す）
 */
export const tuck = (list: readonly Lock[], over: readonly Lock[]): Lock[] =>
  list.map((lock): Lock => {
    const [[a, b, z], w] = lock;
    /** 毛束のまん中の線の上の点（locks と同じ 2次の曲線） */
    const at = (t: number): Dot2 => {
      const [p, q, r] = [(1 - t) * (1 - 2 * t), 4 * t * (1 - t), t * (2 * t - 1)];
      return [p * a[0] + q * b[0] + r * z[0], p * a[1] + q * b[1] + r * z[1]];
    };
    let end = 1;
    for (const other of over) if (other !== lock) {
      const poly = pathPoints(locks([other], 0), 6);
      const under = Array.from({ length: TUCK_FINE + 1 }, (_, i) => poly.some((line) => within(line, ...at(i / TUCK_FINE))));
      const out = under.lastIndexOf(true);
      const same = list.includes(other);
      if (out < 0 || (out === TUCK_FINE && !same) || 1 - out / TUCK_FINE > SPUR) continue;
      const into = under.lastIndexOf(false, out) + 1;
      const before = into - 1;
      end = Math.min(end, ((same || 1 - out / TUCK_FINE > SPUR_LONG) && before > TUCK_FINE * 0.4 ? before : (into + out) / 2) / TUCK_FINE);
    }
    return end === 1 ? lock : [[a, at(end / 2), at(end)], w];
  });
const TUCK_FINE = 24;
/** 0〜1 に収めて、なめらかに 0 → 1 */
export const smooth = (t: number) => {
  const v = Math.min(1, Math.max(0, t));
  return v * v * (3 - 2 * v);
};
/** 閉じた形（点の列）の内側か */
export const within = (poly: readonly (readonly [number, number])[], x: number, y: number) => {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
};

/** ひげの紙の組。jaw・out・lip・neck = 土台の紙 / flow・outFlow・lipFlow = 土台に重ねる毛束の紙 */
export interface Beard {
  jaw: Shape[];
  out: Shape[];
  lip: Shape[];
  neck: Shape[];
  flow: Shape[];
  outFlow: Shape[];
  lipFlow: Shape[];
}
