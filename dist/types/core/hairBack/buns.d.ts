/**
 * 役割: おだんごの髪型と、前髪に合わせた玉の置き場所
 * 入出力: BUNS … 髪型の番号 → 紙を作る関数（style.ts の Styles）。座標は髪の座標
 *   topBun(c, swirl, seat)・seatOf(at, i?) → 頭のてっぺんの玉と、置き場所の番号 at の玉のずれ（ハーフアップも使う）
 *   BALLS … 頭の上に玉のある髪型 → 玉の寸法 / lineOf(front, cradle?) → 前髪の上のふちの線の控え（どちらも点検が読む）
 *   前髪の番号は、線を測る・立つ毛の並びを引く鍵に使うだけ。前髪ごとの例外は書かない（決まりは pattern/ の topSeat.ts・topStand.ts）
 *   cradleOf・seatFront・movesTuft・tuftBeside … hairBack.ts から外へ出す（意味は、その冒頭）
 */
import { type Shape } from '../geom.ts';
import { type TopLine } from '../pattern/topLine.ts';
import { type Ball, type Seat } from '../pattern/topSeat.ts';
import type { Styles } from './style.ts';
/**
 * 頭のてっぺんのおだんご（おだんご・ハーフアップ）: 玉の下は頭の紙にかくれる。首・ゴム・はみ出す毛先は描かない（付け根は頭のうしろ。のぞかせると、ふたのつまみ・札・角に見える）。
 *   玉の色は頭の髪より少し奥の色（alt）を渡す: 同じ色だと、頭とつながったこぶに見える。玉の上は、一覧の絵の上のはし（枠の座標 -10）との間に 1 以上あける
 */
export declare const topBun: (c: string, swirl: string, [dx, up, k]: Seat) => Shape[];
/** 頭の上に玉のある髪型 → その玉。玉の置き場所（pattern/topSeat.ts）も、前髪の立つ毛をよける範囲（pattern/topStand.ts）も、この寸法だけから決まる。頭の上に玉のある髪型を足す時は、ここに玉を書く（tests/pattern-top.test.mjs が、1つずつ点検する） */
export declare const BALLS: Readonly<Record<number, readonly Ball[]>>;
/** 前髪 front の立つ毛の並びの番号（hairFront.ts の STAND_ROWS）: うしろ髪 kind の玉が台に収まる並び。0 = いつもの並び */
export declare const cradleOf: (kind: number, front: number) => number;
/** 頭のてっぺんに立つはね毛を、玉の横へ回す角度（度。0 = 玉にかからないので、そのまま） */
export declare const movesTuft: (kind: number, front: number) => number;
export declare function lineOf(kind: number, cradle?: number): TopLine;
/** うしろ髪 kind の玉を、前髪に合わせて置く場所の番号（seatOf が読む）。-1 = いつもの場所（頭の上に玉の無い髪型も） */
export declare function seatFront(kind: number, frontKind: number, cradle?: number): number;
/** 置き場所の番号 → i 番目の玉のずれ */
export declare const seatOf: (at: number, i?: number) => Seat;
/** 前髪の図形のうちはね毛（tuft の印の紙）だけを、頭の丸みに沿って玉の横へ回す（degrees = movesTuft の値）。ほかの図形はそのまま */
export declare function tuftBeside(front: Shape[], degrees: number): Shape[];
/** おだんごの髪型: おだんご・おだんご2つ・低めのおだんご・ゆるおだんご */
export declare const BUNS: Styles;
