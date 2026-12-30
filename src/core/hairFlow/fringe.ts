/**
 * 役割: まっすぐ下ろす前髪・切りそろえた前髪の毛束
 * 入出力: fringe(ys, { half, seen }) / bangs(ys, …) → 毛束の紙（ys(x) = 前髪の下のふちの高さ）/ ROUND_Y → まるい前髪の下のふち
 */
import { wave } from '../geom.ts';
import { both, LOCK_LIFT, one, weave, type Sheet, type Spine, type Tone } from './sheet.ts';

const at = (x: number, k: number) => 50 + (x - 50) * k;
/**
 * まっすぐ下ろす前髪: てっぺんから、前髪の線 ys(x) まで下ろす帯。左右対称。外側から重ねて、まん中を最後に。
 *   毛先の切り口は、前髪の線のかたむきに合わせる（弧の前髪で、階段に見せない）。steps = 帯ごとの長さの差
 */
export function bangs(ys: (x: number) => number, { half = 21.5, n = 3, w = 9.8, tip = 0.86, tones = [1, 0, 2, 1] as readonly Tone[], steps = [0.3, -0.3, 0.25, -0.2] as readonly number[] } = {}): Sheet[] {
  const strand = (x: number, i: number): Spine => {
    const y = ys(x) + steps[i % steps.length];
    const slope = (ys(x + 0.5) - ys(x - 0.5)) * 6;
    const down = (k: number) => 11 + (y - 11) * k;
    return [[at(x, 0.2), 11], [at(x, 0.74), down(0.32)], [at(x, 0.97) + slope * 0.8, down(0.62)], [x + slope, down(0.82)], [x, y]];
  };
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = 50 + (half * (n - i)) / n;
    const tone = tones[i % tones.length];
    if (i === n) return one(tone, strand(x, i), w, tip, 0.35);
    return both(tone, strand(x, i), w, tip, 0.35);
  });
}
/** 切りそろえた前髪の毛束の境目（まん中から外のはしまでを 1 とした横の位置。はばはふぞろい）と、色（まん中の毛束は髪の色。はね毛・ぴょこの根もとと続く） */
const FRINGE_MARKS = [-1, -0.7, -0.36, -0.14, 0.2, 0.44, 0.74, 1] as const;
const FRINGE_TONES = [0, 2, 1, 0, 2, 1, 0] as const;
/** 毛束を置く、見えるはば（前髪の線の上。髪の座標）の下限。これより細くしか見えない毛束は置かない（横の髪のきわに、色ちがいの細い切れはしが残る） */
export const LOCK_SEEN = 3;
/**
 * 切りそろえた前髪: てっぺんから前髪の線 ys(x) まで下ろす毛束。境の線をとなりへふくらませて重ね、下のはしはどの毛束も ys の線そのもの（1本の線。段・切りそこねを作らない）。
 *   おでこへ影を落とすのは、いちばん下に敷く1枚（全部の毛束を合わせた1本の輪郭 cast）だけ。毛束の影は cast の中だけに描く
 *   half = 毛束の外のはし（まん中から）/ seen = 上にのる横の髪の内のふち [左, 右]（まん中からの距離。無しは half まで全部見える。もみあげ sides() は帯のはしにかかるだけで毛束を切らないので、half のままでよい）
 *   横の髪のきわの毛束は、横の髪の内のふちで終わらせる（先を横の髪に切らせない）。見えるはばが LOCK_SEEN に足りない物は置かず、となりの毛束を横の髪のふちまで広げる。
 *   左右の片方だけが見える組は、まん中の色にする（濃淡を片側へかたよらせない）
 */
export function fringe(ys: (x: number) => number, { half = 26, seen = [half, half] as readonly [number, number] } = {}): Sheet[] {
  // 頭のてっぺんから x へ下りる線（帯の境目）
  const line = (x: number) => {
    const y = ys(x);
    const down = (k: number) => 11 + (y - 11) * k;
    return [[at(x, 0.2), 11], [at(x, 0.6), down(0.2)], [at(x, 0.86), down(0.45)], [at(x, 0.98), down(0.72)], [x, y]] as const;
  };
  // いちばん外の帯の外のはしは、頭の輪郭の外を通す（途中で切れる短い線を残さない）
  const rimLine = (x: number) => {
    const y = ys(x);
    const out = (v: number) => (x > 50 ? v : 100 - v);
    return [[at(x, 0.2), 11], [out(80), 14], [out(85), 28], [out(80.4), Math.min(40, y - 2)], [x, y]] as const;
  };
  const hem = Array.from({ length: 21 }, (_, k) => 50 + half - (half * k) / 10).map((x) => [x, ys(x)] as const);
  const cast = `${wave(hem)} L${wave([...rimLine(50 - half)].reverse()).slice(1)} L${wave(rimLine(50 + half)).slice(1)} Z`;
  const marks = FRINGE_MARKS.map((v) => 50 + v * half);
  const bulge = (pts: readonly (readonly [number, number])[], dx: number) => pts.map(([x, y], i) => [x + dx * [0.2, 1, 1.1, 0.7, 0][i], y] as const);
  const spans = marks.slice(1).map((to, i) => [Math.max(marks[i], 50 - seen[0]), Math.min(to, 50 + seen[1])] as const);
  const shown = spans.map(([from, to]) => to - from >= LOCK_SEEN);
  const [first, last] = [shown.indexOf(true), shown.lastIndexOf(true)];
  const own = spans.slice(first, last + 1).map(([a, b], k): Sheet => {
    const i = first + k;
    const [from, to] = [i === first ? spans[0][0] : a, i === last ? spans[spans.length - 1][1] : b];
    const end = Array.from({ length: 6 }, (_, k) => from + ((to - from) * k) / 5).map((x) => [x, ys(x)] as const);
    const [l, r] = [i ? bulge(line(from), -2) : rimLine(from), i < marks.length - 2 ? bulge(line(to), 2) : rimLine(to)];
    return { tone: FRINGE_TONES[i] && !shown[spans.length - 1 - i] ? 2 : FRINGE_TONES[i], lift: LOCK_LIFT, within: cast, d: `${wave(l)} L${wave(end).slice(1)} L${wave([...r].reverse()).slice(1)} Z` };
  });
  return [{ tone: 0, d: cast }, ...weave(own, first % 2 === 0)];
}

/** まるい前髪の毛先の弧 */
export const ROUND_Y = (x: number) => 40.9 + ((x - 50) / 24) ** 2 * 5.6;
