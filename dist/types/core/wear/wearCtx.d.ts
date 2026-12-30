import type { Wear } from './types.ts';
export interface WearCtx {
    kind: number;
    c: string;
    fit: number;
    plain: Wear;
    top: string;
    edge: string;
    ink: string;
    tie: string;
    collar: string;
    inside: string;
    onWhite: string;
    jawEdges: () => readonly [number, number];
    tuck: (top: number) => number;
    slip: (top: number) => number;
}
export declare function wearCtx(kind: number, c: string, shape: number, drop: number, fit: number): WearCtx;
