import { type Sheet } from './sheet.ts';
/** 外のふちは、土台の外のふちより 0.9 内（影を土台の上におさめる。頭の外へ出すと、毛先を収める形の始まる高さ〔CAP_Y〕から急に濃いすじが出る） */
export declare const SIDE_OUT = "M75.6 26 C77.4 31 78.4 37 78.3 43 C78.1 47.6 77 51.4 74.6 54.6";
export declare const SIDE_R = "M75.6 26 C77.4 31 78.4 37 78.3 43 C78.1 47.6 77 51.4 74.6 54.6 C73.2 53.4 72 51.4 71.5 48.6 C70.8 45 71 41 72.3 37 C73.6 33.4 75 30 75.6 26 Z";
/** 土台の外のふちに落ちたもみあげの影と、下からのぞく明るい毛束の細いすじをおおう紙（影なし・髪の色） */
export declare const rim: (d: string) => Sheet;
export declare const RIM: Sheet;
/** 上がふくらんだ輪郭（七三分け）のふち */
export declare const RIM_PART: Sheet;
/** つんつんのもみあげのふち（外の線がこめかみでふくらまない） */
export declare const RIM_SPIKY: Sheet;
export declare const SIDE: Sheet;
/**
 * もみあげの影を落とす紙（すぐ上に同じもみあげを影なしで重ねる）: 内のふちを、高さ y（前髪のはし・生えぎわの横の終わり）より上で外へにがす。
 *   影が出るのは肌の上だけ。髪の上に影を落とすと、左のこめかみだけに途中で始まる細い濃い線が見える（影は右下へずれるので右には出ない）
 */
export declare const sideCast: (y: number) => Sheet;
export declare const SIDE_FLAT: Sheet;
export declare const sides: (y: number, edge?: Sheet) => Sheet[];
/** 短い前髪の横の髪（sideRound）の内のふちが、前髪のはしに合う所（まん中からの距離） */
export declare const ROUND_IN = 11.2;
/** 短い前髪の横の髪: 前髪のはしへ、丸くつながる（額の角を四角い窓にしない・前髪のはしの下に暗いすき間を見せない）。y = 前髪のはしの高さ */
export declare const sideRound: (y: number) => string;
/** その影を落とす紙: 内のふちを前髪のはしのすぐ上で外へにがす（影は肌の上にだけ） */
export declare const roundCast: (y: number) => string;
/** マッシュの横の髪（右）: 前髪の毛先の弧から、そのまま耳の上まで丸く続く1枚。土台の下のふちをおおう */
export declare const RIM_MASH: Sheet;
export declare const MASH_SIDE: Sheet;
/** うしろ髪と重ねるときのマッシュの横の髪: 下はつなぎの紙の中で終わる */
export declare const MASH_JOINED: Sheet;
/** マッシュの横の髪（MASH_SEAM）の内のふちが、前髪のはしに合う所（まん中からの距離） */
export declare const MASH_IN = 15.3;
/** マッシュの横の髪の内のふち（前髪の帯の上）に落ちた影をおおう帯（影なし・髪の色。左だけに影の線が出るため） */
export declare const MASH_SEAM: Sheet;
/** 横の髪の紙（もみあげ・そのふちをおおう紙）か */
export declare const isSide: (s: Sheet) => boolean;
export declare const isRim: (s: Sheet) => boolean;
/** 左右を返す（もみあげは左右対称なので、そのまま） */
export declare const flipSheet: (s: Sheet) => Sheet;
