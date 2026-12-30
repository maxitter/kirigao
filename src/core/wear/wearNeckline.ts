/**
 * 役割: 首まわりのふち（リブ）と、中に着る T シャツ。
 * 入出力: rib(首まわり, 色, はば) → 柄（on）/ sides(色) → リブのはしのつなぎ / rim(えりの内のふちのパス, 地) → えりの内側の影 / TEE_PANEL・TEE_RIB → 中に着る T シャツ
 */
import { NECKLINES } from '../base.ts';
import { fill, flat, flip, line, mix, type Shape } from '../geom.ts';
import { INK } from '../palette.ts';
import type { Neckline } from './types.ts';
import { crease, SHIRT } from './wearColor.ts';
import { pair } from './wearPaper.ts';

// ---- 首まわり ----
/**
 * 首まわりのふち（リブ）。切りこみの線に沿う帯を、柄（on）として肩の紙の形で切る: 両はしが肩の線でそろい、首の後ろへ回りこんで見える
 *   （紙として上に重ねると、両はしが丸い棒の先のように肩の線の上へ飛び出す）。w = 見えるはば
 */
export const rib = (n: Neckline, c: string, w = 1.6): Shape => line(`${NECKLINES[n]} ${flip(NECKLINES[n])}`, c, w * 2);
/** リブのはしのつなぎ（肩の紙の手前）。首のはし 60 と切りこみの間の細いくさび形のすき間を、リブの色でうめる（首や肩の紙のうしろに置くと、紙の影が落ちて濃い点に見える） */
export const sides = (c: string): Shape => flat(fill(pair('M59.95 79.2 H61.6 L61 80.9 L59.95 82.4 Z'), c));
/**
 * えりの内のふちに沿う細い影（右。左右とも同じ）。えりの紙の影は右下へ落ちるので、左のえりの内側にしか出ない。白いえりが肌・シャツに溶けず、左右がそろって見えるように、
 *   えりの下に、まん中でふくらみ両はしで消える細い紙を敷く。top = えりの角・foot = 左右の合わさる所・by = ふちから内へふくらむ所（曲線の引き寄せる点）
 */
export const rim = (d: string, ground: string): Shape => flat(fill(pair(d), crease(ground)));
/** 中に着る T シャツ（首まわりは丸く切りこむ）。外の角は、首の付け根（60.8・79.2）のすぐ外・すぐ下（肩の紙の下にかくれる所）に置く。肩の線より上へ出すと、白い切れはしが見える */
export const TEE_PANEL = fill('M39.2 79.2 C40.2 82.8 44.4 85.4 50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2 L61.6 79.7 L57.5 101 H42.5 L38.4 79.7 Z', SHIRT);
/** 中の T シャツの丸首のリブ（はしは上着の下に入る） */
export const TEE_RIB = line('M39.8 80.8 C41.4 83.8 45.2 85.8 50 85.8 C54.8 85.8 58.6 83.8 60.2 80.8', mix(SHIRT, INK, 0.16), 1.5);
