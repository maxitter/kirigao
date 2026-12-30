import { type SetsPage, type TilesPage } from '../core/spec.ts';
import type { Look } from './history.ts';
export type Picks = TilesPage | SetsPage;
export declare const listOf: (page: Picks, look: Look) => number[];
export declare function markAt(page: Picks, { face, colors }: Look): number;
export declare function pickAt(page: Picks, look: Look, i: number): Look;
export declare function tileKey(page: Picks, look: Look, i: number): string;
export declare function tileSvg(page: Picks, look: Look, i: number, key?: string): string;
/** 先に作っておく。作ったら true、もうあったら false */
export declare function warmTile(page: Picks, look: Look, i: number): boolean;
