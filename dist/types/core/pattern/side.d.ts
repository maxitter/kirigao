/**
 * 役割: 髪の横の面のデータ（sideData.ts）を、番号から引く道具。うしろ髪の横の紙（hairBack/）と、前髪とのつなぎの紙（hairFlow/）が、同じ1つの値から線を作る
 * 入出力: panelOf(back) → 横の面（耳をかくさない髪型は undefined）/ endOf(front) → 前髪の横の終わり方 / backSide(back) → うしろ髪の面の性質
 *   outer(back) → 横の紙の外のふち「C…」（SHOULDER から下へ。RIM のすぐ後に続ける）/ outerUp(back) → 同じ線を下から上へ「L… C…」（RIM_UP がすぐ後に続く）
 *     横の面を書いていない髪型で呼ぶと例外（書き忘れたまま描かない）
 */
import { type BackSide, type FrontEnd, type SidePanel } from './sideData.ts';
/** 外のふちのはじまり: 前髪の輪郭（hairFront.ts の TOP）と、横の髪のふちのはじまり（strands.ts の RIM）の終わりの点 */
export declare const SHOULDER: readonly [79.2, 43];
export declare const backSide: (back: number) => BackSide;
export declare const panelOf: (back: number) => SidePanel | undefined;
export declare const endOf: (front: number) => FrontEnd;
export declare const outer: (back: number) => string;
export declare const outerUp: (back: number) => string;
