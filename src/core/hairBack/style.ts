/**
 * 役割: うしろ髪の形を作る関数の型（Styles）と、髪型が使う色
 * 入出力: inkOf(c, deep, hatY, front, cut) → Ink（髪の色・奥の色と、そこから作る色・帽子の高さなど）
 *   Styles … 髪型の番号 → (Ink) → Drawn（紙。層の意味は hairBack.ts の冒頭）
 */
import { mix, type Shape } from '../geom.ts';
import { isLight, WHITE } from '../palette.ts';

/** 髪型1つを描くのに渡す物 */
interface Ink {
  /** 髪の色 */
  c: string;
  /** 奥の色 */
  deep: string;
  /** 髪の色と奥の色の間（うしろの束・頭の上の玉） */
  alt: string;
  /** 結び目のゴムの色 */
  band: string;
  /** 巻いた毛のすじの色（髪の色の玉・頭の上の玉） */
  swirl: string;
  topSwirl: string;
  /** 深くかぶる帽子が髪を切る高さ（髪の座標。渡さない髪型・帽子なしは null） */
  hatY: number | null;
  /** 頭の上の玉の置き場所の番号（buns.ts の seatFront の値。seatOf で読む。-1 = いつもの置き場所） */
  front: number;
  /** 姫カットの横の髪の切り口の高さ（髪の座標） */
  cut: number;
}
/** 髪型1つの紙。shoulder・tail は、ある髪型だけ */
interface Drawn {
  behind: Shape[];
  over: Shape[];
  shoulder?: Shape[];
  tail?: Shape[];
}
/** 髪型の番号 → その形 */
export type Styles = Readonly<Record<number, (ink: Ink) => Drawn>>;

/** 結び目のゴム・巻いた毛の色: 明るい髪では髪より暗く・ほかの髪では髪より明るく（黒い髪でも帯が見える） */
const tieColor = (c: string, deep: string) => (isLight(c) ? mix(c, deep, 1.9) : mix(c, WHITE, 0.3));
/** おだんごの奥の色の割合（頭の上の玉は頭のうしろにあるので、頭の髪よりこの分だけ奥の色）と、巻いた毛のすじの色: 玉の色 ball（髪の色 c を奥の色へ t だけ寄せた色）より少しだけ明るく（明るい髪では暗く。どちらの玉でも同じくらいの差） */
const BEHIND = 0.45;
const swirlColor = (c: string, deep: string, t = 0) => (isLight(c) ? mix(c, deep, t + 0.65) : mix(mix(c, deep, t), WHITE, 0.14));
/** 髪の色と奥の色から、髪型が使う色をそろえる */
export const inkOf = (c: string, deep: string, hatY: number | null, front: number, cut: number): Ink => ({
  c, deep, hatY, front, cut,
  alt: mix(c, deep, BEHIND), band: tieColor(c, deep), swirl: swirlColor(c, deep), topSwirl: swirlColor(c, deep, BEHIND),
});
