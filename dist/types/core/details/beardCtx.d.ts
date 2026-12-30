import { type Reach } from '../fit.ts';
import type { Shape } from '../geom.ts';
import { type Dot, type Lock } from './beardGeom.ts';
import { type Edge } from './beardEdge.ts';
/** 種類ごとのひげが見る寸法。m = 口の高さ / mouthS = 口の大きさ / c = あごの先の高さ / H = 穴の横の半分 / mid = 口のまん中の高さ / low = 口の下のはし＋あき / S = 鼻の下のひげの横の広がり */
export interface Ctx {
    hair: string;
    skin: string;
    shape: number;
    m: number;
    mouthS: number;
    mouthKind: number;
    hem: number;
    dip: number;
    c: number;
    edge: Edge;
    deep: string;
    two: (dark: string, pale: string) => Shape[];
    reach: Reach;
    mouthAt: (dx: number, pts?: Reach['pts']) => [number, number];
    H: number;
    mid: number;
    low: number;
    S: number;
    holeLow: (dx: number, pts?: Reach['pts']) => number;
    holeBoth: (dx: number) => number;
    hole: () => string;
    lipEdge: (dx: number, y: number) => [number, number];
    stache: Dot[];
    lipLocks: (list: Lock[]) => Lock[];
}
export declare function beardCtx(kind: number, hair: string, m: number, shape: number, hem: number, dip: number, mouthKind: number, mouthS: number, skin: string): Ctx;
