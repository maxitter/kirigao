import type { SidePanel } from '../pattern/sideData.ts';
import type { Sheet } from './sheet.ts';
/**
 * 横の髪（もみあげ）の影をなくして、そのすぐ上につなぎの紙を敷く。前髪の毛先はその上にのる（つなぎの紙で毛先を切らない）。
 *   横の髪の紙が無い前髪（ツーブロック）は、つなぎの紙だけ
 */
export declare const joinedSheets: (kind: number, panel: SidePanel | undefined, drop: number, shape: number, cradle: number) => Sheet[];
