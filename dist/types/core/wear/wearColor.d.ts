export declare const SHIRT = "#F6EFE0";
/** 枠の下へ続く柄・紙の、下のはし（肩の紙の下のはしと同じ。舞台に写す範囲 STAGE の下のはし） */
export declare const BELOW = 130;
export declare const GOLD = "#C9A24E";
export declare const RED = "#A8503C";
export declare const NAVY = "#2F3F5E";
/** 上着（マフラーの下のコート） */
export declare const COAT = "#6A645C";
export declare const rgb: (h: string) => number[];
/** 2つの色の遠さ（RGB の距離。0 〜 441） */
export declare const apart: (a: string, b: string) => number;
/** これより近い2色は、小さな飾り（ボタン・線）を地にのせると溶けて見える */
export declare const NEAR = 100;
/** 地の上の線・柄の色: 明るい地には紺・濃い地には白 */
export declare const mark: (ground: string) => "#2F3F5E" | "#F6EFE0";
/** 色の決まっている物（ネクタイ・金ボタン・えんじのスカーフ）を地にのせる色: 地と見分けられるならその色・近すぎるときは線の色 */
export declare const onto: (ground: string, want: string) => string;
/** 同じ布の縫い目・ふち・合わせ目の色: 地より一段暗く。墨に近い濃い地（黒・紺・えんじ・茶色）では、暗くしても見えないので一段明るく */
export declare const seam: (ground: string, t?: number) => string;
/** 影の線（前の重なり・えりの内側・折り目）の色: どの布でも、かならず地より暗い。墨に近い濃い地では、墨より深い色へ、青などのふつうの布と同じくらいの差（RGB の距離 45）だけ寄せる（明るい線は、影でなく貼ったテープに見える。寄せすぎると黒い線に見える） */
export declare const DEEP = "#0C0908";
export declare const crease: (ground: string, t?: number) => string;
/** 同じ布をもう1枚重ねた紙（えり・前立て）の色: 明るい布は少し暗く（肌・白い背景に溶けない）・ほかは少し明るく */
export declare const over: (ground: string) => string;
export declare const isRed: (c: string) => c is "#74363A" | "#A8503C" | "#CC9895";
