export type Spine = readonly (readonly [number, number])[];
export interface Strand {
    spine: Spine;
    w: number;
    root?: number;
    tip?: number;
}
/** 前髪の毛束の紙1枚。tone = 紙の色（0: 髪の色 / 1: 明るさの違う色 / 2: そのまん中） */
export interface Sheet {
    tone: 0 | 1 | 2;
    d: string;
    /** 紙の浮き（影の強さ）。無ければ層の値。0 = 影なし（下の紙とひと続きに見せる） */
    lift?: number;
    /** 紙のふちの線の太さ（無しは 0.4）。土台・うしろ髪の面と同じ所までおおう紙は 1.2 */
    w?: number;
    /** とかし上げた毛束（もみあげの先まで1枚で続く。つなぎの紙は、この上に敷く） */
    comb?: true;
    /** 紙と影を、この形の中だけに描く（毛束の影は髪の上だけに落とす。おでこへ出すと、つぎ目ごとに影の点が並ぶ） */
    within?: string;
}
export type Tone = Sheet['tone'];
/** 髪の面に重ねる毛束の浮き（影の強さ） */
export declare const LOCK_LIFT = 1.3;
export declare const r2: (v: number) => number;
export declare const mirrorSpine: (spine: Spine) => Spine;
/** 毛束1本 */
export declare const one: (tone: Tone, spine: Spine, w: number, tip?: number, root?: number) => Sheet;
/** 右の毛束と、左右に返した毛束を、1枚の紙にする */
export declare const both: (tone: Tone, spine: Spine, w: number, tip?: number, root?: number) => Sheet;
/** 毛束の列を、交互の色の紙にする（ななめに流す髪。first = 1枚目の色） */
export declare const turns: (list: Strand[], first: 0 | 1) => Sheet[];
/** 右の形（パス）と、左右に返した形を、1枚の紙にする */
export declare const pairOf: (tone: Tone, d: string) => Sheet;
/**
 * 1つおきに手前へ出す（どの毛束も、となりの上か下になる）。
 *   下の毛束の影は、手前の毛束がすっかりおおうので描かない（図形を減らす。見た目は同じ）。右のはしの毛束だけは、となりが無いので影が見える
 *   even = 1本目（0 から数えた偶数番目）を奥にするか
 */
export declare const weave: (list: Sheet[], even?: boolean) => Sheet[];
/** 3次曲線（始点 p・終点まで6つの数）を、はじめから t の所で切った物。[C の文字列, 切った点] */
export declare function upTo([x0, y0]: readonly [number, number], [x1, y1, x2, y2, x3, y3]: readonly number[], t: number): [string, number, number];
