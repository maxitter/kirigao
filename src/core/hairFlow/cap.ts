/**
 * 役割: 前髪ごとの、土台の形に収めて重ねる毛束の表
 * 入出力: FRONT[前髪の番号] → 紙の並び（奥から手前へ）。毛束の無い前髪も [] と書く（書き忘れは tests/rules/ready.part.test.mjs が止める） / FRONT_JOINED[前髪の番号] → 横をおろしたうしろ髪と組む時だけ並びを替える前髪の、その並び
 */
import { HAWK_TIPS } from '../hairFront.ts';
import { ASYM_WORN } from '../hatFringe.ts';
import { bangs } from './fringe.ts';
import { both, one, turns, type Sheet, type Strand } from './sheet.ts';
import { flipSheet } from './sides.ts';

/** 左で分けて、右へ流す */
const SWEEP: Strand[] = [
  { spine: [[40, 9], [72, 10.4], [89, 44]], w: 26, tip: 0.6 },
  { spine: [[38, 15], [58, 17.6], [71, 33]], w: 9.6, tip: 0.06 },
  { spine: [[37, 16], [57, 25], [75, 48]], w: 11, tip: 0.2 },
  { spine: [[35.5, 17], [47, 28], [65, 44]], w: 10, tip: 0.12 },
];
const SWEEP_R = turns(SWEEP, 0);
/** ツーブロック × 横をおろしたうしろ髪: いちばん外の広い束は影なし（髪の色のまま）・下の束はつなぎの紙の手前でとがらせる（束の影の線を、つなぎの紙の上のはしで四角く切らない） */
const SWEEP_JOINED: Sheet[] = turns([SWEEP[0], SWEEP[1], { spine: [[37, 16], [55, 24], [71.2, 40.4]], w: 10, tip: 0.06 }, SWEEP[3]], 0).map((s, i): Sheet => (i ? s : { ...s, lift: 0 }));
/** 手前の毛束（hairFrontFree）のすきまにのぞく、奥の髪: どれも髪の色・影なし（明るい毛束の一部だけが、毛先の無い切れはしに見えるため） */
const SWEEP_DARK: Sheet[] = SWEEP_R.map((s): Sheet => ({ ...s, tone: 0, lift: 0 }));

/** まん中で分けて、左右へ流す */
const CENTER: Sheet[] = [
  both(0, [[52, 11], [73, 16], [85, 48]], 16, 0.5),
  both(0, [[52, 13], [69, 23], [80, 54]], 11, 0.3),
];

/** てっぺんから、横へ下ろす（まっすぐ下ろす前髪の、横の髪） */
const DOWN: Sheet[] = [both(0, [[56, 11], [76, 24], [80.5, 58]], 9, 0.8), both(0, [[54, 11], [71, 24], [75.5, 58]], 8, 0.8)];

/** 短い髪（てっぺんから、ふちへ向かう毛束） */
const SHORT: Sheet[] = [both(1, [[54, 11], [76, 22], [83, 50]], 12, 0.2), both(0, [[53, 11], [70, 22], [77, 44]], 10, 0.12)];

/** ツーブロックの分け目から左の束 */
const TWO_LEFT: Sheet = one(1, [[37, 12], [30, 24], [28, 42]], 8, 0.08);
export const FRONT: Record<number, Sheet[]> = {
  // なし・坊主・くるくる: 毛束は無い / 13・15〜17（とかし上げる髪）・31: 毛束は free.ts だけ
  0: [], 1: [], 13: [], 15: [], 16: [], 17: [], 18: [], 31: [],
  2: SHORT, 3: DOWN, 4: DOWN, 5: DOWN, 6: SWEEP_DARK, 7: SWEEP_DARK.map(flipSheet), 8: CENTER, 9: CENTER, 10: SWEEP_DARK, 11: DOWN, 12: [...bangs(() => 60, { w: 9.8, tones: [0, 1, 0, 2] }), ...DOWN],
  14: [],
  19: DOWN, 20: SWEEP_DARK, [ASYM_WORN]: SWEEP_DARK, 21: SWEEP_DARK,
  22: [],
  23: DOWN, 24: CENTER, 25: [...SWEEP_R, TWO_LEFT], 26: SHORT.map((s): Sheet => ({ ...s, tone: 0 })), 27: DOWN, 28: SWEEP_DARK.map(flipSheet), 29: DOWN,
  // ソフトモヒカン: 生えぎわ・横のふちの根もとから、頭の上の毛先4つ（hairFront.ts の HAWK_TIPS）へ立つ毛束。紙のふちまでおおう（同じ太さの濃いふちを1周させない）。根もとは生えぎわより下から始める（土台で切り抜かれる。生えぎわの上で終えると、四角い切り口が見える）
  30: [
    one(0, [[27.2, 48.4], [29.4, 38.6], [33.3, 28.9], [40, 20]], 8.6, 0.1, 0.9), one(0, [[72.8, 48.4], [70.6, 38.6], [66.7, 28.9], [61.6, 20.9]], 8.6, 0.1, 0.9),
    one(1, [[38.2, 43], [41.8, 27.6], [HAWK_TIPS[0][0], HAWK_TIPS[0][1] - 0.4]], 7, 0.08, 0.9), one(2, [[62.6, 43], [60.4, 27.6], [HAWK_TIPS[3][0], HAWK_TIPS[3][1] - 0.4]], 7, 0.08, 0.9),
    one(2, [[44.2, 40], [46.4, 27], [46.7, 19.9]], 6.6, 0.08, 0.9), one(1, [[56.3, 40], [55.4, 27], [HAWK_TIPS[2][0], HAWK_TIPS[2][1] - 0.4]], 6.6, 0.08, 0.9),
    one(0, [[50, 37], [50.4, 26], [HAWK_TIPS[1][0], HAWK_TIPS[1][1] - 0.4]], 7, 0.08, 0.9),
  ],
  32: [], 33: DOWN, 34: SHORT, 35: [],
};
/** 横をおろしたうしろ髪と組む時だけ、並びを替える前髪: ツーブロック */
export const FRONT_JOINED: Readonly<Record<number, Sheet[]>> = { 25: [...SWEEP_JOINED, TWO_LEFT] };
