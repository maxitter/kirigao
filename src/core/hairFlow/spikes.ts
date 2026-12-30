/**
 * 役割: つんつん（生えぎわから毛先へ立つ毛束）
 * 入出力: spikes() → 毛束の紙 / cradled(cradle) → 頭の上に玉がある時の並び（横の髪もふくむ）/ DEEP → 根もとをはちまきの帯の中まで下ろした毛束（前髪の番号 → 紙）
 */
import { pathPoints, wave } from '../geom.ts';
import { cradleRow, HAIRLINES, SPIKE_DIPS, SPIKE_TIPS, type SpikeRow } from '../hairFront.ts';
import { r2, type Sheet, type Tone } from './sheet.ts';
import { RIM_SPIKY, sides } from './sides.ts';

/** 生えぎわ（髪の座標の線）の、x での高さ。土台・下敷きのふちより 1 下までおおう（comb の根もとと同じ高さ） */
const hairlineY = (path: string): ((x: number) => number) => {
  const pts = pathPoints(path, 24)[0].map(([x, y]) => [0.9346 * x + 3.271, 0.9434 * y + 2.83 + 1] as const).filter(([, y]) => y < 45);
  return (x) => {
    const i = Math.max(1, pts.findIndex(([px], k) => k > 0 && (px - x) * (pts[k - 1][0] - x) <= 0));
    const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    return ax === bx ? ay : ay + ((by - ay) * (x - ax)) / (bx - ax);
  };
};
/**
 * つんつんの毛束: 根もとは生えぎわの線にそろえて1本にまとめ（下がとがった葉の形にしない）、そこから毛先へ立つ。輪郭の1つの山（谷・毛先・谷）をそのまま内へ縮めた形なので、輪郭の外へ出ない。
 *   額へ下りる毛は描かない: 肌のまん中の細い髪は、1本でも牙・つめ・ひびに見える
 */
const SPIKE_ROOTS = [27.4, 29.4, 33.4, 41, 50.2, 58.4, 66.2, 70.6, 72.6] as const;
const SPIKE_TONES: readonly Tone[] = [2, 1, 0, 1, 2, 0, 1, 2];
/** はちまきの下（deep）: 根もとが生えぎわで終わらず、帯の中（この高さ）までまっすぐ下りる */
const SPIKE_DEEP = 43;
const SPIKE_USUAL: SpikeRow = { tips: SPIKE_TIPS, dips: SPIKE_DIPS, roots: SPIKE_ROOTS, tones: SPIKE_TONES };
/** row = 毛束の並び（頭の上に玉がある時は、玉の下の台をはさむ並び） */
export function spikes(deep = false, { tips, dips, roots: at, tones }: SpikeRow = SPIKE_USUAL): Sheet[] {
  const low = hairlineY(HAIRLINES[13]);
  const roots = (i: number): string => {
    const [a, b] = [at[i], at[i + 1]];
    // 額の外（横の髪の上）は、横の髪の中で細く終わる
    if (!i || i === tips.length - 1) return '';
    if (deep) return `L${b} ${SPIKE_DEEP} L${a} ${SPIKE_DEEP}`;
    const xs = Array.from({ length: 13 }, (_, k) => b + ((a - b) * k) / 12);
    return xs.map((x) => `L${r2(x)} ${r2(low(x))}`).join(' ');
  };
  // 玉をのせる台: 生えぎわから玉の下へ向かってせばまる毛束3本（上のはしは土台の弧で切れる）
  const bed = (i: number, bulge: number): Sheet[] => {
    const [[l, ly], [r, ry]] = [dips[i - 1], dips[i]];
    const [root, top] = [[0, 0.3, 0.7, 1], [0, 0.36, 0.64, 1]].map((cut) => (from: number, to: number, k: number) => from + (to - from) * cut[k]);
    return [0, 2, 1].map((k): Sheet => {
      const [a, b] = [root(at[i], at[i + 1], k), root(at[i], at[i + 1], k + 1)];
      const [ta, tb] = [top(l + 0.2, r - 0.2, k), top(l + 0.2, r - 0.2, k + 1)];
      const y = Math.min(ly, ry) - bulge - 1;
      const xs = Array.from({ length: 13 }, (_, n) => b + ((a - b) * n) / 12);
      return { tone: (k === 1 ? 1 : tones[i]) as Tone, d: `M${r2(ta)} ${r2(y)} L${r2(tb)} ${r2(y)} L${r2(b)} ${r2(low(b))} ${xs.map((x) => `L${r2(x)} ${r2(low(x))}`).join(' ')} Z`, lift: 0.7 };
    });
  };
  // 山の点を、その毛束の根もとのまん中へ向けて内へ寄せる
  const toward = ([x, y]: readonly [number, number], i: number, by: number): [number, number] => {
    const [cx, cy] = [(at[i] + at[i + 1]) / 2, 36];
    const d = Math.hypot(cx - x, cy - y);
    return [r2(x + ((cx - x) / d) * by), r2(y + ((cy - y) / d) * by)];
  };
  const last = tips.length - 1;
  return tips.flatMap((tip, i): Sheet[] => {
    if (typeof tip === 'number') return bed(i, tip);
    const top = toward(tip, i, 1.8);
    const left = i ? toward(dips[i - 1], i, 0.9) : ([21.6, 33] as [number, number]);
    const right = i < last ? toward(dips[i], i, 0.9) : ([78.4, 33] as [number, number]);
    const [from, to] = i === 0 ? [[29, 42], [29, 42]] : i === last ? [[71, 42], [71, 42]] : [at[i], at[i + 1]].map((x) => [r2(x), r2(low(x))]);
    // 毛先から根もとまで1本のなめらかな線（谷で折らない）
    const down = wave([top, right, to] as [number, number][]);
    const up = wave([from, left, top] as [number, number][]);
    return [{ tone: tones[i], d: `${up} L${down.slice(1)} ${roots(i)} Z`, lift: 0.7 }];
  }).sort((a, b) => a.tone - b.tone);
}

/**
 * 生えぎわから立てる前髪（いまはつんつんだけ）の、根もとを帯の中まで下ろした毛束。はちまきが生えぎわをかくす時（hatUnder.ts）だけで使う:
 *   いつもの毛束を帯で切ると、帯のすぐ上に生えぎわの弧が残って、髪の中に別の物が埋まって見える
 */
export const DEEP: Readonly<Record<number, Sheet[]>> = { 14: spikes(true) };
/** 頭の上に玉がある時のつんつん（hairFront.ts の CRADLES）の、FREE[14] のかわり */
export const cradled = (cradle: number): Sheet[] => [...sides(40, RIM_SPIKY), ...spikes(false, cradleRow(cradle))];
