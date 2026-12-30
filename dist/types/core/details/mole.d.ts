import { type Shape } from '../geom.ts';
import type { Spots } from './spots.ts';
export declare const MOLE_NAMES: readonly ['なし', '右目の下', '左目の下', '右のほお', '左のほお', '口の右', '口の左', 'あご'];
/** 口の下・あごに置くほくろか（口の方が、ほくろの分だけ上で止まる） */
export declare const isChinMole: (kind: number) => kind is 7;
export declare const MOLE_R = 0.84;
/** ほくろと、口・めがねのふちの間に、これだけあける */
export declare const MOLE_GAP = 0.6;
/** あごのほくろは、顔の中心からこれだけ右 */
export declare const CHIN_MOLE_DX = 2.8;
/** 目の下・ほおのほくろを置ける、いちばん外（中心から）: ほおに下りる髪の先より高い所では、その髪の内側 */
export declare const moleOut: (shape: number, y: number) => number;
/**
 * ほくろは、①顔の紙の中（ふちから FACE_MARGIN 以上内側）②口のふちから MOLE_GAP 以上はなれた所 ③めがねの下のふちより MOLE_GAP 以上、下に置く。
 *   ④目の下・ほおのほくろは、ほおに下りる髪（base.ts の CHEEK_HAIR）の内側に置く（髪に半分かくれない。どの髪型でも同じ所）
 *   のぞむ所が決まりをみたさない顔（広い口・大きい口・めがね・ほっそりした輪郭）では、決まりをみたすいちばん近い所へ動かす。
 *   あごのほくろは、口の下に置く（口の方が、ほくろの分だけ上で止まる。draw.ts の layout）。
 *   口があごの限りまで下がって、口の下に入らない顔（めがね・口ひげ・鼻をよけた顔）では、ほかのほくろと同じに、いちばん近い所へ動かす
 */
export declare function mole(kind: number, L: Spots): Shape[];
