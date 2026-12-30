import { type Sheet } from './sheet.ts';
export declare const SIDE_SHORT_CAST: Sheet;
export declare const SIDE_SHORT: Sheet;
export declare const RIM_SHORT: Sheet;
export declare const SHORT_TUFTS: Sheet[];
export declare const shaped: (sheets: Sheet[] | undefined, shape: number) => Sheet[] | undefined;
/** ベリーショートをほかの前髪と同じ厚みで描くとき（hairFront.ts の TOP_SHORT）: もみあげもほかの前髪と同じ紙 */
export declare const thickSheets: (sheets: Sheet[]) => Sheet[];
