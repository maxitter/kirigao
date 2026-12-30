import { type SpikeRow } from '../hairFront.ts';
type Range = readonly [number, number];
export declare const bedsOf: ({ tips, dips }: SpikeRow) => Range[];
export declare const collides: ([a, b]: Range, ranges: readonly Range[]) => boolean;
export declare function rowFor(front: number, ranges: readonly Range[]): number;
export declare function tuftTurn(front: number, ranges: readonly Range[]): number;
export {};
