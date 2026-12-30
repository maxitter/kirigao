/**
 * 役割: 似顔絵の土台（輪郭・耳・首・肩）の形（純粋なデータ）。
 *   頭の上半分（y=22〜48・幅 25〜75）はどの輪郭でも同じなので、髪型と輪郭は自由に組み合わせられる。
 *   頭まわり（輪郭・耳・目鼻・髪・帽子・めがね・ひげ）は「頭の座標」で描き、置くときに HEAD_T で縦長のたまご形に写す。首・肩・服は枠の座標でそのまま描く。
 * 入出力: headPath(shape) → 輪郭のパス / chinY(shape) / jawY(shape, dx) → 輪郭の下のふちの高さ（頭の座標。中心から dx だけ横の所。輪郭のはばの外は -Infinity）/ SHAPE_NAMES / ears(kind, skin, shade) / neck(skin) / shoulders(neckline) → 肩の紙のパス
 *   HEAD_T（頭の座標 → 枠の座標の transform）/ hx(x)・hy(y)（同じ写し方を数で）・headY(y)（hy の逆）/ HEAD_SX・HEAD_SY
 *   NECK_X（首の右はし）/ COLLAR（えりの付け根。右）
 */
import { type Shape } from './geom.ts';
export declare const HEAD_SX = 0.93;
export declare const HEAD_SY = 1.1;
export declare const HEAD_T: string;
export declare const hx: (x: number) => number;
export declare const hy: (y: number) => number;
/** hy の逆（枠の座標の高さ → 頭の座標） */
export declare const headY: (y: number) => number;
export declare const SHAPE_NAMES: readonly ['まる', 'たまご', 'ほっそり', 'ふっくら', 'しかく', 'ベース型', '逆三角', 'おもなが', 'まんまる', 'しもぶくれ'];
/**
 * ほおに下りる髪の限り: 先は高さ TIP_Y まで・顔のふちから IN だけ内側まで・中心から HALF まで（髪の座標）。顔に付ける点（ほくろ）は、この内側に置く
 */
export declare const CHEEK_HAIR: {
    readonly TIP_Y: 61;
    readonly IN: 3.4;
    readonly HALF: 18.4;
};
export declare const headPath: (shape: number) => string;
export declare const chinY: (shape: number) => number;
/** 輪郭の下半分のふちの点（右半分。(75, 48) からあごの先まで。頭の座標） */
export declare const jawLine: (shape: number) => readonly (readonly [number, number])[];
export declare function jawY(shape: number, dx: number): number;
export declare const EAR_NAMES: readonly ['ふつう', '小さめ', '大きめ'];
/** ほおのふちの x（右。頭の座標）: 高さ y（48 より下）で輪郭の線が通る所の、いちばん外 */
export declare function cheekX(shape: number, y: number): number;
/**
 * ピアスの穴（右。頭の座標）。耳かざりを付ける所。
 *   穴は耳に決まった位置（耳たぶのまん中）。ただし、見えている耳たぶ（ほおのふち〜耳の外のふち）の中におさめる:
 *   ほおの広い輪郭（まんまる・しもぶくれ）でほおの紙がかかるときは外へ、ほおの細い輪郭で耳たぶの外のふちに寄るときは内へよける
 */
export declare const lobe: (kind: number, shape: number) => [number, number];
export declare function ears(kind: number, skin: string, shade: string): Shape[];
/** 首の右はし（左は 100 − NECK_X） */
export declare const NECK_X = 60;
/** えりの付け根（右）。肩の紙はここから外へ下りる */
export declare const COLLAR: readonly [number, number];
/** 首まわりの切りこみ（右半分。前の中心からえりの付け根まで） */
export declare const NECKLINES: {
    readonly crew: 'M50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2';
    readonly wide: 'M50 87.6 C56.6 87.6 60.4 84 60.8 79.2';
    readonly v: 'M50 92.4 L60.8 79.2';
    readonly shirt: 'M50 89.6 L60.8 79.2';
    readonly sailor: 'M50 88.2 L60.8 79.2';
    readonly hood: 'M50 90.6 C57.4 88 63 83.6 63.6 79.45';
    readonly kimono: 'M50 95 L60.8 79.2';
    readonly deep: 'M50 101 L60.8 79.2';
    readonly open: 'M50 101 C52.6 93 58.4 85.4 60.8 79.2';
    readonly high: 'M50 78.6 L60.8 79.2';
};
/**
 * 体（首・肩・服）を下げる量（枠の座標）。あごの下に、どの輪郭でも首が見えるように、体をあごに合わせる:
 *   あごの先が低い輪郭（おもなが・ほっそり）と、首のはしでふちが低い輪郭（しかく・ベース型）では、そのぶん体を下げる。基準は「まる」（下げない）。上げることは無い
 *   これが無いと、あごがえりにかぶさる・首が見えず顔がえりにじかにのる
 *   首は「まる」より NECK_GIVE だけ短くなってよい（全部を下げると、あごの長い輪郭で服が枠の下へ切れてほとんど見えなくなる）
 */
export declare const NECK_GIVE = 1.5;
export declare const bodyDrop: (shape: number) => number;
export declare const shoulders: (neckline: keyof typeof NECKLINES, drop?: number) => string;
/** 首（頭のうしろから、服の中まで）。drop = 体を下げる量（下のはしだけのばす。上は頭のうしろ） */
export declare const neck: (skin: string, drop?: number) => Shape[];
