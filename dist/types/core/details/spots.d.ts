/**
 * 役割: 顔の中の目・鼻・口・めがねの位置の一覧（しわ・ほくろが、これを見て置き場所を決める）。
 * 入出力: 型 Spots のみ（draw.ts の layout が作って、lines・mole に渡す）
 */
export interface Spots {
    shape: number;
    eyeY: number;
    eyeDx: number;
    noseY: number;
    mouthY: number;
    /** 口の種類と大きさ */
    mouth: number;
    mouthS: number;
    /** 口が、中心から横・下・上へ届く長さ（大きさを掛けた値。線の太さを含む。上は 0 以下） */
    mouthHalf: number;
    mouthDown: number;
    mouthUp: number;
    /** めがねの下のふちの高さ（線の太さを含む）。めがねなしは -Infinity */
    rimY: number;
}
