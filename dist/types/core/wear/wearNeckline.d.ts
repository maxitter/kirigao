import { type Shape } from '../geom.ts';
import type { Neckline } from './types.ts';
/**
 * 首まわりのふち（リブ）。切りこみの線に沿う帯を、柄（on）として肩の紙の形で切る: 両はしが肩の線でそろい、首の後ろへ回りこんで見える
 *   （紙として上に重ねると、両はしが丸い棒の先のように肩の線の上へ飛び出す）。w = 見えるはば
 */
export declare const rib: (n: Neckline, c: string, w?: number) => Shape;
/** リブのはしのつなぎ（肩の紙の手前）。首のはし 60 と切りこみの間の細いくさび形のすき間を、リブの色でうめる（首や肩の紙のうしろに置くと、紙の影が落ちて濃い点に見える） */
export declare const sides: (c: string) => Shape;
/**
 * えりの内のふちに沿う細い影（右。左右とも同じ）。えりの紙の影は右下へ落ちるので、左のえりの内側にしか出ない。白いえりが肌・シャツに溶けず、左右がそろって見えるように、
 *   えりの下に、まん中でふくらみ両はしで消える細い紙を敷く。top = えりの角・foot = 左右の合わさる所・by = ふちから内へふくらむ所（曲線の引き寄せる点）
 */
export declare const rim: (d: string, ground: string) => Shape;
/** 中に着る T シャツ（首まわりは丸く切りこむ）。外の角は、首の付け根（60.8・79.2）のすぐ外・すぐ下（肩の紙の下にかくれる所）に置く。肩の線より上へ出すと、白い切れはしが見える */
export declare const TEE_PANEL: Shape;
/** 中の T シャツの丸首のリブ（はしは上着の下に入る） */
export declare const TEE_RIB: Shape;
