import { type Face } from './code.ts';
import { type Shape } from './geom.ts';
import { type LayerKey } from './layers.ts';
import { type FaceColors } from './palette.ts';
/** One layer: shapes that move together. */
export interface Group {
    key: LayerKey;
    t?: string;
    clip?: 'face' | 'hair' | 'torso';
    lift?: number;
    each?: boolean;
    mask?: Shape;
    shapes: Shape[];
}
/** A face as shapes and colors, before it becomes SVG. */
export interface FaceArt {
    bg: string;
    head: string;
    headT: string;
    torso: string;
    hatY: number | null;
    /** 帽子の横へ出る髪を丸く収める切り抜き（枠の座標。hatSide.ts）。あるときは、hatY の横線の代わりに、この形で髪を切る */
    hatClip?: string;
    /** 首を包む服（タートル・立ちえり・マフラー）を着ているか。点検 V10 が読む（描画は使わない） */
    wrap: boolean;
    /** あご・ほおに紙のあるひげを選んでいるか。点検 V11 が読む（描画は使わない。紙が消えた絵でも、選んだことが分かる） */
    chinBeard: boolean;
    groups: Group[];
}
/** 鼻の下のはしと、口の上のはしの間に、あけておく高さ（頭の座標） */
export declare const FEATURE_GAP = 1.2;
/** めがねの大きさ（枠の座標で、どの向きにも同じ倍率） */
export declare const GLASS_S = 0.98;
/** めがねの中心は、目の高さからこれだけ下（頭の座標） */
export declare const GLASS_DY = 0.3;
/** めがねの下のふちと、口（口ひげがあれば、口ひげ）の上のふちの間に、これだけあける（頭の座標）。めがねは口・口ひげにかからない */
export declare const GLASS_GAP = 0.6;
/** 口ひげの上のはしは、鼻の下のはしより、これ以上上へ入らない（頭の座標）。鼻は口ひげの手前に重なるが、口ひげは鼻の下に見える */
export declare const LIP_UNDER_NOSE = 1.2;
/** 目は、つまみのいちばん上より上へは押し上げない（つまみで行けない高さへ押しこんで、前髪・帽子の下に隠さない） */
export declare const EYE_TOP: number;
/** 鼻は、つまみのいちばん上より 1目盛り分上までしか押し上げない */
export declare const NOSE_TOP: number;
/**
 * まゆの高さ（目の中心から。頭の座標）。つまみを下げても、目に重ならない高さ（fit.ts の browFloor）で止まる。
 *   下げられる幅がつまみ 3目盛り分に足りない組では、その幅を 3目盛りに同じずつ分ける（途中の目盛りから動かなくなるつまみを作らない）
 */
export declare function browRise(face: Face): number;
/**
 * 目・眉・鼻・口の置き場所（微調整を反映。頭の座標）。めがね・ほくろ・ひげもこれに合わせる。上から順に決めて、下の決まりが上の決まりを崩さない:
 *   ① 口と口ひげは、どの輪郭・どの微調整でもあごの中に収まる（あごのほくろを付けた顔・あごやほおにひげのある顔では、その分だけ上で止まる）
 *   ② めがねは、口・口ひげにかからない（口を下げ、足りない分は目と眉とめがねを EYE_TOP まで上げる）
 *   ③ 鼻と口は重ならない。口ひげは、鼻の下に見える（足りない分を、口を下へ・鼻を上へ、半分ずつ。鼻は NOSE_TOP まで）
 *   口ひげは、口の上のふちに合わせて置く（口が口ひげにかかる口では、口ひげを lipLift だけ上げる。①②③ は、上げたあとの口ひげで決める）
 *   ゆずる順: ②③ が、目・鼻を限りまで上げても足りない顔では、あごのほくろの分を返して、口をあごの限りまで下げる
 *     （ほくろの方が、口の下からよこへ動く。details.ts の mole）。目・鼻を、限りより上へ押し出さない
 *   まゆは、目（まぶた・まつ毛・大きさ・傾きこみ）に重ならない高さまでしか下がらない（browRise）
 *   動かした値は小数2けた。丸めは、いつも間を広げる向き
 */
export declare function layout(face: Face, rise?: number): {
    shape: number;
    eyeY: number;
    eyeDx: number;
    eyeS: number;
    eyeRot: number;
    browY: number;
    browDx: number;
    browRot: number;
    noseY: number;
    noseS: number;
    mouthY: number;
    /** 口ひげを置く高さ（口の中心より lift だけ上） */
    lipY: number;
    mouthS: number;
    mouth: number;
    mouthHalf: number;
    mouthDown: number;
    mouthUp: number;
    rimY: number;
};
/** かぶり物と前髪の組 → おさめ方（pattern/worn.ts。寸法と札で決まる） */
export declare const tuckOf: import("./pattern/worn.ts").TuckOf;
export declare const EYE_S = 0.78;
/** めがねの大きさ（枠の座標での倍率）。レンズは頭の縦横比でつぶさない */
/** めがねの左右のふちの間に、鼻が見えるはばを必ずあける: 顔の中心から、ふちの内側のはしまで（線の太さを含む。頭の座標） */
export declare const NOSE_CLEAR = 1.6;
export declare function faceArt(picked: Face, opt?: {
    blink?: boolean;
    colors?: Partial<FaceColors>;
}): FaceArt;
