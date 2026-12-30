import { type Shape } from '../geom.ts';
export declare const GLASSES_NAMES: readonly ['なし', 'まる', 'しかく', 'ウェリントン', 'ボストン', 'オーバル', 'ハーフリム', '太ぶち まる', '太ぶち しかく', 'ふちなし', 'サングラス まる', 'サングラス', '小さいまる', 'フォックス'];
export declare function glasses(kind: number, c: string): {
    tint: Shape[];
    frame: Shape[];
    r: number;
};
/**
 * 左右のレンズをつなぐブリッジ（頭の座標。中心は x 50）。丸・ボストンは上へ反る細い弧、しかく・ウェリントンは上寄りの太くまっすぐめの橋、太ぶちはふちと一体の太さ、ふちなしは細い金具
 *   from = 顔の中心から、レンズの内のはしまで / gy = レンズの中心の高さ
 */
export declare function bridge(kind: number, c: string, from: number, gy: number): Shape[];
/**
 * めがねのつる（右。レンズの座標。レンズの色と同じ層に描く＝目と前髪の下・顔の紙の上）: ふちの外の上の角から、顔のふちまで。
 *   長さは目の間かく・輪郭で変わるので、顔のふちの位置から出す（顔の外へ飛び出さない・途中で終わって宙に浮かない）。はしは顔のふちにそって切る（その先は顔の横へ回って見えない）
 *   gx・gy = レンズの中心（顔の中心から横・頭の座標の高さ）/ sx・sy = レンズの座標 → 頭の座標の倍率
 */
export declare function temple(kind: number, c: string, shape: number, gx: number, gy: number, sx: number, sy: number): Shape[];
export declare function glassInner(kind: number): number;
export declare function glassDown(kind: number): number;
