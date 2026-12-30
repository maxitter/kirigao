import { type Beard } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
/** あごのひげの大きさ: w=輪郭のふちでの横の半分 / h=高さ / over=あごの先より下へ出る長さ / n=片側の毛先の数 */
export declare const CHIN_FULL: {
    w: number;
    h: number;
    over: number;
    n: number;
};
export declare const CHIN_MID: {
    w: number;
    h: number;
    over: number;
    n: number;
};
export declare const CHIN_SMALL: {
    w: number;
    h: number;
    over: number;
    n: number;
};
type ChinSize = typeof CHIN_FULL;
export declare function chinBeard(f: Paper, { w: w0, h, over, n }: ChinSize): Pick<Beard, 'jaw' | 'out' | 'flow' | 'outFlow' | 'neck'>;
export {};
