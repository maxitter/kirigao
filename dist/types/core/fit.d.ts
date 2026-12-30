import { type Shape } from './geom.ts';
/** 顔のふちから、これだけ内側に置く（頭の座標） */
export declare const FACE_MARGIN = 0.8;
export interface Reach {
    up: number;
    down: number;
    half: number;
    pts: readonly (readonly [number, number, number])[];
}
export declare function reachOf(shapes: readonly Shape[]): Reach;
export declare const mouthReach: (kind: number) => Reach;
/** くちびる（口の紙のうち、うすく重ねる肌の影＝えくぼをのぞいた物）の届く範囲。ひげの紙が口のまわりにあける穴は、これだけをよける */
export declare const lipsReach: (kind: number) => Reach;
export declare const noseReach: (kind: number) => Reach;
/** まゆと目の間に、これだけあける（頭の座標） */
export declare const BROW_GAP = 0.3;
/** まゆは、目の中心よりこれだけ外にある（頭の座標。draw.ts の browDx） */
export declare const BROW_DX = 0.3;
export declare function browFloor(eyeKind: number, browKind: number, eyeS: number, eyeRot: number, browRot: number): number;
export declare function mouthFloor(shape: number, kind: number, scale: number): number;
/** 口のかたまり（大きさ 1 のまま置く物。口ひげ）の中心を置ける、いちばん下の高さ（頭の座標） */
export declare function reachFloor(shape: number, reach: Reach): number;
/** 点（ほくろ）の中心を置ける、いちばん下の高さ。点を囲む正方形の、外・下の角で測る（丸のふちで測るより少し内側になる。安全側の決まり） */
export declare const dotFloor: (shape: number, dx: number, r: number) => number;
