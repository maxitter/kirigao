import { type Beard } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
/** ライン */
export declare function lineBeard(f: Paper): Pick<Beard, 'jaw' | 'out' | 'flow' | 'outFlow' | 'neck'>;
/** フルひげ */
export declare function fullBeard(f: Paper): Pick<Beard, 'jaw' | 'out' | 'flow' | 'outFlow' | 'neck'>;
