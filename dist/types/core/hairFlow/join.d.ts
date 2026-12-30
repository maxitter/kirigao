import type { End, SidePanel } from '../pattern/sideData.ts';
import { type Sheet } from './sheet.ts';
export declare const plankFloor: (back: number, shape: number) => number | undefined;
export declare const join: (end: End, panel: SidePanel | undefined, drop?: number, shape?: number) => Sheet[];
