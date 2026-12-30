/**
 * 役割: エディタの絵（SVG）。24×24 の枠・線の太さ 2・端と角は丸め。毛・唇・帽子のような「面」の物は塗りで描く。
 * 入出力: icon(name) → '<svg …>'（色は currentColor・大きさは CSS の .ic）
 *   絵ごとの SHIFT は、見た目の重心でなく「墨の付いた範囲」が枠のまん中に来るようにずらす量
 */
import type { CategoryIcon } from '../core/spec.ts';
type Name = CategoryIcon | 'undo' | 'redo' | 'dice' | 'close' | 'check' | 'reset';
export declare function icon(name: Name): string;
export {};
