/**
 * 役割: うしろ髪の面に重ねる毛束と、その色付け。どちらを重ねるかは、うしろ髪の札（pattern/sideData.ts の strands）で決まる
 * 入出力: STRANDS[札] → 毛束の並び / paint(strands, color, layer) → 描く図形（2色を左右の組ごとに交互に使う）
 */
import { type Shape } from '../geom.ts';
import type { BackSide } from '../pattern/sideData.ts';
import type { Strand } from './sheet.ts';
export declare const STRANDS: Readonly<Record<NonNullable<BackSide['strands']>, Strand[]>>;
export declare const paint: (strands: Strand[] | undefined, c: string, layer: string) => Shape[];
