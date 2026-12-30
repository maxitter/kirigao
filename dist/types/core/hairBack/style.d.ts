/**
 * 役割: うしろ髪の形を作る関数の型（Styles）と、髪型が使う色
 * 入出力: inkOf(c, deep, hatY, front, cut) → Ink（髪の色・奥の色と、そこから作る色・帽子の高さなど）
 *   Styles … 髪型の番号 → (Ink) → Drawn（紙。層の意味は hairBack.ts の冒頭）
 */
import { type Shape } from '../geom.ts';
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
/** 髪の色と奥の色から、髪型が使う色をそろえる */
export declare const inkOf: (c: string, deep: string, hatY: number | null, front: number, cut: number) => Ink;
export {};
