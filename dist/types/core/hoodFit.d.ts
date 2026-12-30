import { type Sheets, type Strands } from './pattern/strandCloth.ts';
import type { Area } from './pattern/strandGrid.ts';
export declare function hasBackCloth(wear: number): boolean;
/** 服の布と、その手前の紙の升目 [右, 左]。fit = しまい方（点検が、しまった形も測る） */
export declare function clothOf(wear: number, shape: number, fit?: number): readonly Sheets[];
/** うしろ髪の、布の手前に下がる束と、布のうしろの髪の升目 [右, 左] */
export declare function hairOn(back: number, area: Area): readonly Strands[];
/** 布の外に残る太さ [右, 左] */
export declare function clothLeft(wear: number, back: number, shape: number): number[];
export declare function hoodFit(wear: number, back: number, shape: number): number;
