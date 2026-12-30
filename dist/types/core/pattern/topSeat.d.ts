/**
 * 役割: 型紙の約束 2 の決まり。頭の上の玉（おだんご）の置き場所を、髪の上のふちの線（topLine.ts）から決める（純粋な関数）。前髪の番号は知らない。
 * 入出力: Ball … 玉1つの、いつもの場所と大きさ（髪の座標。y が小さいほど上）。way = 'up' 頭のてっぺんの玉（上へよける）/ 'out' 頭の横上の玉（外へよける）
 *   seatsOf(balls, line) → 玉ごとの Seat [右へ, 上へ, 大きさ]（いつもの場所からのずれ。大きさは、玉の上のはしを止めたまま掛ける）
 *   rangeOf(ball) → 玉のある範囲 [左, 右]（いつもの場所での x。topStand.ts が、前髪の立つ毛をよける範囲に使う）
 *   SMALL_BALL … 標準の玉（きっちり結んだ小さな玉）/ ROOF … 玉の上のはしの限り（髪の座標）/ HIDDEN_OK … かくれてよい割合の上の限り（点検が使う）
 * 決まり:
 *   てっぺんの玉: ① ふちの傾きの分だけ、低い側へ寄せる ② ふつうの前髪の時と同じ割合だけ、下が髪にかくれる高さまで上げる・となりに立つ毛先より CLEAR 高く出す
 *     ③ 玉の下に、囲まれた小さなすきまを残さない ④ 上は ROOF まで。それでも深くかくれる前髪では、低い側へ横によけるか小さくする（動きの小さい方）
 *   横上の玉: かくれる割合が HIDDEN_OK をこえる側だけ、外へよける。左右とも同じくらいよける前髪では、同じだけよける（つりあい）
 */
import { type TopLine } from './topLine.ts';
export interface Ball {
    x: number;
    y: number;
    rx: number;
    ry: number;
    way: 'up' | 'out';
}
export type Seat = readonly [dx: number, up: number, k: number];
export declare const SMALL_BALL: Ball;
/** 一覧の絵の上のはしは枠の座標で -10。そこから 1.3 あける（1 ＋ 小さい絵の1画素）。髪の座標に直す（枠 = 1.166 × 髪 − 12.4。draw.ts の HAIR_T） */
export declare const ROOF: number;
/** 玉の下に囲まれて残ってよいすきま（髪の座標の面積。点検 V3 の穴 0.5 の半分） */
export declare const POCKET_OK = 0.25;
/** 横上の玉: かくれてよい割合の上の限り・よけ終える割合・1段・上げる割合と限り（外へ 1 で 上へ 0.25。頭の丸みからはなさない）・外への限り */
export declare const HIDDEN_OK = 0.24;
/** 置いた玉（だ円） */
export declare const placed: (b: Ball, [dx, up, k]: Seat) => {
    x: number;
    y: number;
    rx: number;
    ry: number;
};
export declare const rangeOf: (b: Ball) => readonly [number, number];
export declare function seatsOf(balls: readonly Ball[], line: TopLine): Seat[];
