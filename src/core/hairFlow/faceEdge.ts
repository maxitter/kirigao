/**
 * 役割: 顔のふちの位置と、つなぎの内のふちを顔のふちに沿わせる線
 * 入出力: faceX(shape, y) → 顔のふち（右）の x（髪の座標。輪郭ごとに覚えて使い回す）
 *   onFace・hugEnd・hugAt・hug → 前髪の横の先から合流点まで、顔のふちに沿って下りる線（cover.ts・join.ts が使う）
 */
import { cheekX } from '../base.ts';
import { r2 } from './sheet.ts';

/** 頭の上半分の弧（base.ts の headPath と同じ。頭の座標） */
const HEAD_TOP = [50, 22, 63.8, 22, 75, 33.6, 75, 48] as const;
/** 顔のふちの x（右。髪の座標）: 髪の座標の高さ y で。draw.ts の HAIR_T（髪は、頭の (50, 50) を中心に 1.07 × 1.06倍して描く）の逆 */
export function faceX(shape: number, y: number): number {
  const kept = (faceXs[shape] ??= new Map<number, number>());
  let x = kept.get(y);
  if (x === undefined) {
    x = faceXAt(shape, y);
    if (kept.size >= 4000) kept.clear();
    kept.set(y, x);
  }
  return x;
}
/** 前に出した faceX（輪郭ごと）。髪を組み立てる間、同じ高さを何十回も聞かれるので使い回す */
const faceXs: Map<number, number>[] = [];
function faceXAt(shape: number, y: number): number {
  const yh = 50 + (y - 50) * 1.06;
  let xh: number;
  if (yh < 48) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = HEAD_TOP;
    const at = (t: number, p0: number, p1: number, p2: number, p3: number) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(mid, y0, y1, y2, y3) < yh) lo = mid;
      else hi = mid;
    }
    xh = at((lo + hi) / 2, x0, x1, x2, x3);
  } else {
    xh = cheekX(shape, yh);
  }
  return 50 + (xh - 50) / 1.07;
}
export const HUG_STEP = 0.5;
/** 内がわへ入る量のへり方（大きいほど、目の高さまで深いまま下りて、M の手前で丸く顔のふちへ寄る） */
const HUG_POW = 2;
/** 寄せる線のいちばん短い長さ（上のはし → M の高さの差）。これより短いと、線が急に曲がるので、元の形のままにする。マッシュ × ほっそり（2.79）がいちばん短い */
export const HUG_MIN = 2.5;
/** つなぎの紙のふちの線の半分（紙は w 1.2 の線でふちどる。塗られるふちは、形よりこの分外） */
export const JOIN_PAD = 0.6;
/** 顔のふちの傾き（下へ 1 進むと外へいくつ出るか。髪の座標） */
const faceLean = (shape: number, y: number): number => (faceX(shape, y + 0.3) - faceX(shape, y - 0.3)) / 0.6;
/**
 * 顔のふちの高さ y の点から、ふちに直角に外へ JOIN_PAD だけはなれた点へのずれ [dx, dy]。
 *   つなぎの紙の形をここに置くと、塗られるふち（形 ＋ 線の半分）が、顔のふちの真上に来る。
 *   横にだけ JOIN_PAD ずらすと、ふちがななめの所（ほおの下）で、塗られるふちが顔の中へ 0.2 ほど入って、M に小さなこぶが出る
 */
const padAt = (shape: number, y: number): readonly [number, number] => {
  const lean = faceLean(shape, y);
  const n = Math.hypot(1, lean);
  return [JOIN_PAD / n, (-JOIN_PAD * lean) / n];
};
/** 点が、顔のふちから JOIN_PAD より内がわにあるか（＝ この点を通る紙のふちが、顔にかかるか） */
export const onFace = (shape: number, [x, y]: readonly [number, number]): boolean => x <= faceX(shape, y) + JOIN_PAD * Math.hypot(1, faceLean(shape, y));
/** M（高さ my）に当たる、顔のふちの上の高さ */
export const hugEnd = (shape: number, my: number): number => {
  let end = my;
  for (let k = 0; k < 4; k++) end = my - padAt(shape, end)[1];
  return end;
};
/** 顔のふちの高さ y に当たる、寄せる線の上の点 [x, y]。end（M）より下は、顔のふちの真上（ふちに直角に JOIN_PAD 外） */
export function hugAt(shape: number, ax: number, ay: number, end: number, lean?: number): (y: number) => readonly [number, number] {
  const deep = faceX(shape, ay) + padAt(shape, ay)[0] - ax;
  const span = end - ay;
  // lean = 上のはし (ax, ay) へ来る線の傾き。あれば、その向きのまま始める（上のはしで折れない）
  const turn = lean === undefined || Math.abs(deep) < 0.05 ? 0 : ((faceLean(shape, ay) - lean) * span) / deep;
  const k = Math.max(-4, Math.min(0.5, turn));
  return (y) => {
    const u = Math.min(1, (y - ay) / span);
    const w = (1 - u ** HUG_POW) ** 2 + k * u * (1 - u) ** 2;
    const [dx, dy] = padAt(shape, y);
    return [faceX(shape, y) + dx - deep * w, y + dy * Math.max(0, Math.min(1, 1 - w))];
  };
}
/**
 * つなぎの内のふち: 前髪の横の先 A から下は、顔のふちの少し内がわを顔のふちに沿って下り、合流点 M（高さ end）で顔のふちに重なる。
 *   内がわへ入る量は、A でいちばん大きく、M で 0（向きも顔のふちと同じ ＝ 肌の輪郭に角を作らない。ほおの広い輪郭でも、つなぎの下からほおが飛び出さない）
 *   戻り値: M の手前から A の手前までの折れ線（下 → 上）
 */
export function hug(shape: number, ax: number, ay: number, my: number, lean?: number): string {
  const end = hugEnd(shape, my);
  const at = hugAt(shape, ax, ay, end, lean);
  const pts: string[] = [];
  for (let y = end - HUG_STEP; y > ay + HUG_STEP / 2; y -= HUG_STEP) pts.push(`L${at(y).map(r2).join(' ')}`);
  return pts.join(' ');
}
