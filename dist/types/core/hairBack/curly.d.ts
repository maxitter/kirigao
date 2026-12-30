import type { Styles } from './style.ts';
/** 巻き毛のうず1つ: 紙に刷った線（前髪のくるくるとそろえる）。turn = 巻く向き */
export declare const whorl: (x: number, y: number, r: number, turn: 1 | -1) => string;
/** 巻き毛の髪型: パーマ・ソバージュ */
export declare const CURLY: Styles;
