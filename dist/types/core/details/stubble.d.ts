import { type Shape } from '../geom.ts';
import type { Paper } from './beardPaper.ts';
import type { Beard } from './beardGeom.ts';
/** 無精ひげの色（肌に、髪の色を混ぜる割合。不透明）: [ふちのうすい土台, 中の土台, 短い毛]。うすい / こいめ */
export declare const STUBBLE: readonly [0.07, 0.14, 0.5];
export declare function stubble(f: Paper, [rim, ground, hairs]: readonly [number, number, number], step: number, base: string, core: string, own?: boolean): Shape[];
/** 無精ひげ（1 = うすい・11 = こいめ） */
export declare function stubbleBeard(f: Paper, dark: boolean): Pick<Beard, 'jaw'>;
