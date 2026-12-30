import { type Shape } from '../geom.ts';
import { type Dot, type Lock } from './beardGeom.ts';
import type { Ctx } from './beardCtx.ts';
/** 首・あごの下の紙の部品 */
declare function edgePaper(k: Ctx): {
    nape: (over: number, half: number) => Shape[];
    flows: (deep: readonly Lock[], light: readonly Lock[]) => {
        flow: Shape[];
        outFlow: Shape[];
    };
    brim: (from: number, over: number, n: number) => Shape;
    tuft: (w: number, jw: number, b: number, n: number) => Dot[];
};
/** あごの紙・口を囲む輪の部品 */
declare function jawSheets(k: Ctx): {
    jawPaper: (inner: readonly Dot[], cut?: string) => string;
    sheets: (inner: readonly Dot[], from: number, cut?: string, rim?: string) => Shape[];
    lipRim: () => string;
};
/** もみあげ〜ほおの線と毛束の部品 */
declare function cheekParts(k: Ctx): {
    cheekLine: (drop: number) => Dot[];
    cheekLocks: () => [Lock[], Lock[]];
};
/** 種類ごとのひげが使う、寸法と紙の部品の全部 */
export type Paper = Ctx & ReturnType<typeof edgePaper> & ReturnType<typeof jawSheets> & ReturnType<typeof cheekParts>;
export declare const paperOf: (k: Ctx) => Paper;
export {};
