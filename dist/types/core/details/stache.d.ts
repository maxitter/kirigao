/**
 * 役割: 口ひげ（うすい口ひげ・口ひげ・口ひげとあごひげの口ひげ）の形。口の上のふちに沿わせる。
 * 入出力: stacheOn(形, 上げる量, 口の届く範囲, 口の大きさ, えくぼをのぞいた口のはば) → { d: 土台の形, fit: 毛束を形に合わせる } /
 *   stacheLip(kind, hair, skin, stacheFor) → { lip, lipFlow }（kind が 2・3・8 のとき。それ以外は空）/ stacheLight(W) → 口ひげの毛束
 */
import { type Shape } from '../geom.ts';
import type { Reach } from '../fit.ts';
import { type Dot, type Dot2, type Lock } from './beardGeom.ts';
/** 口ひげの形（口の中心が原点。右半分）: top = 上のふち（2つの山。まん中 → はしの手前）/ low = 下のふち（口に合わせる前。まん中 → はしの手前）/ tip = はし（細くなって下がる。巻かない・口の横へ垂らさない） */
export interface Stache {
    top: readonly Dot[];
    low: readonly Dot2[];
    tip: Dot2;
    /** 横・はしで、左右これだけの間の口の線（口の角・えくぼ）より上に置く（口よりせまい口ひげは、笑った口の内側に入るので小さくてよい） */
    clear: readonly [number, number];
    /** 横の厚みの下限（口の角が上がっている口では、上のふちも上げる。はしが針金のように細くならない） */
    thick: number;
}
/**
 * 口ひげの毛束（明るい紙。片側に1枚）: 上のふちから、口の角の方へななめに下ろす（横向きに流すと、上下2枚のくちびるに見える）。
 *   W = 横ののび（口を囲むひげでは、口のはばに合わせて広げる）。y は口の中心から
 */
export declare const stacheLight: (W: number) => Lock[];
/**
 * 口ひげを、口の上のふちに沿わせる（口との間に目の形の肌をあけない。開いた口・歯に見える）: 下のふちを、口の上のふちから LIP_SKIN 上までのばす・上げる。
 *   lift = 口ひげを上げた量（lipLift）/ reach・mouthS = 口（無ければ、口に合わせる前の形）/ lipHalf = えくぼをのぞいた口のはばの半分 → d = 土台の形 / fit = 毛束を形に合わせて下へのばす
 */
export declare function stacheOn({ top, low, tip, clear, thick }: Stache, lift?: number, reach?: Reach, mouthS?: number, lipHalf?: number): {
    d: string;
    fit: (list: readonly Lock[]) => Lock[];
};
/** 口ひげの形に合わせる関数（beard が、口があれば口の上のふちに沿わせた物を渡す） */
type StacheFor = (form: Stache) => {
    d: string;
    fit: (list: readonly Lock[]) => Lock[];
};
/** 口ひげの紙（kind が 2・3・8 のとき。口ひげの無い種類は空）: lip = 土台 / lipFlow = 毛束 */
export declare function stacheLip(kind: number, hair: string, skin: string, stacheFor: StacheFor): {
    lip: Shape[];
    lipFlow: Shape[];
};
export {};
