/**
 * 役割: 前髪ごとの、土台からはみ出しておでこに垂れる毛束・もみあげの表
 * 入出力: FREE[前髪の番号] → 紙の並び（奥から手前へ）。毛束の無い前髪も [] と書く（書き忘れは tests/rules/ready.part.test.mjs が止める）
 */
import { flip } from '../geom.ts';
import { AHOGE, HAIRLINES } from '../hairFront.ts';
import { ASYM_WORN } from '../hatFringe.ts';
import { above, comb, COMB_LOCKS, locks, whole } from './comb.ts';
import { FACE_LOCK, LOCK_TOP } from './faceLock.ts';
import { fringe, ROUND_Y } from './fringe.ts';
import { curtain, CURTAIN_TIP, LONG_LOCK, parted, swept } from './parted.ts';
import { both, one, pairOf, turns, type Sheet } from './sheet.ts';
import { RIM_SHORT, SHORT_TUFTS, SIDE_SHORT, SIDE_SHORT_CAST } from './short.ts';
import { flipSheet, MASH_IN, MASH_SEAM, MASH_SIDE, RIM, RIM_MASH, RIM_PART, RIM_SPIKY, ROUND_IN, roundCast, SIDE_OUT, SIDE_R, sideRound, sides } from './sides.ts';
import { spikes } from './spikes.ts';
import { curlEnd, overSide, tufts, wisps } from './tufts.ts';

export const FREE: Record<number, Sheet[]> = {
  // なし・坊主・くるくる: 毛束は無い / 25・30（刈った横）: 毛束は cap.ts だけ
  0: [], 1: [], 18: [], 25: [], 30: [],
  // みじかい: はじめの3枚はもみあげ（かぶり物の下にしまう時、hatUnder.ts がこの3枚だけを借りる）
  2: overSide(sides(40), tufts([30.5, 38.9], [[36.4, 41.8, 0, 38.4, 34.6], [46.8, 42.6, 1, 48.2, 38.2], [54.6, 40.4, 0, 57, 33.6], [66, 42.2, 2, 69.8, 38.6]], { temple: [[75, 47], [71.7, 46.4], [70.8, 43.6], [69.85, 40.6]] })),
  3: [...fringe(() => 44.4), ...sides(44.4)],
  4: [...fringe(() => 38.9, { seen: [ROUND_IN, ROUND_IN] }), pairOf(0, roundCast(38.9)), { ...pairOf(0, sideRound(38.9)), lift: 0 }, RIM],
  5: [...fringe(ROUND_Y), ...sides(45)],
  6: [...sides(40), one(0, [[39, 11], [30, 25], [25.5, 41]], 8, 0.12), ...turns(swept(39, [[73.5, 45], [66, 40.8], [56, 39.7], [46, 36.6]]), 1)],
  8: [...sides(44.6), ...parted([[64, 23, 75.4, 47], [59, 26, 67.4, 40.4]], [1, 0])],
  9: [...sides(47.8), ...parted([[65, 25, 75.4, 47.4], [60, 28, 67.2, 47.3]], [1, 0], 10), both(1, [[53.6, 9], [55.8, 26], [59.6, 45.7]], 7.6, 0.1, 0.5)],
  10: [...sides(40, RIM_PART), one(1, [[40, 11], [31, 25], [25, 42]], 8, 0.12), ...turns(swept(41, [[76, 43], [69, 37], [58, 34.6], [47, 32.4]]), 1)],
  11: [...fringe((x) => 45.9 + (Math.abs(x - 50) / 27) ** 2.4 * 7, { half: 22, seen: [MASH_IN, MASH_IN] }), MASH_SIDE, MASH_SEAM, RIM_MASH],
  // シースルー: 細い束5本（2本・2本・1本と寄る）＋ 横の髪へ入るはしの2本。まゆの上でほぼそろう。間の額はたてのすき間6本: はしの2本のほかは前髪の高さの半分より上から開き、ばらばらの高さで閉じる（土台も高い ＝ SHEER_LINE）。はしの束は太めにして、リボン・ヘアピン・花の下に髪を残す
  12: overSide(sides(40), wisps([
    [33, 28.2, 47.6, 4.4, 1.5, 0, 30], [38.2, 39.7, 46.2, 3, -0.7, 1, 28], [43.4, 44.5, 45, 2.9, -0.7, 0, 26.2], [50.4, 52.7, 46.8, 3.3, -1.2, 0, 29],
    [55.7, 57.3, 45.4, 2.9, -0.8, 2, 29.1], [61.6, 64.2, 46.3, 3, -1, 0, 32], [67.9, 71.8, 47.6, 3.5, -1.4, 0, 43],
  ], [28.4, 42.4], [71.8, 43.2], [[75, 46], [73, 44.6]])),
  13: [...sides(40), ...comb(HAIRLINES[13], [1, 0.5, 0], [0, 0], { even: false }), ...locks(HAIRLINES[13], COMB_LOCKS[13])],
  // つんつん: 生えぎわから毛先へ立つ毛束
  14: [...sides(40, RIM_SPIKY), ...spikes()],
  // オールバック: 生えぎわの線はアップバングと同じ
  15: [...sides(40), ...comb(HAIRLINES[13], [1, 0.5, 0], [0, 0], { even: false }), ...locks(HAIRLINES[13], COMB_LOCKS[15])],
  16: [...sides(40), ...comb(HAIRLINES[16], [0, 1], [0]), ...locks(whole(HAIRLINES[16]), COMB_LOCKS[16])],
  17: [...sides(40), ...comb(HAIRLINES[17], [0, 1], [0]), ...locks(whole(HAIRLINES[17]), COMB_LOCKS[17])],
  19: overSide(sides(42), tufts([28.4, 42], [[35.6, 46.6, 0, 37.4, 39], [42, 43, 1, 43.4, 40.2], [51.6, 47.6, 0, 54, 36.8], [59, 44.8, 2, 60.4, 41], [68.6, 47.2, 0, 71.8, 44.4]], { bow: [0.1, -0.06], temple: [[75, 46.6], [73, 45.6]] })),
  20: [...sides(40), LONG_LOCK, one(1, [[39, 11], [31, 25], [25.8, 42]], 8, 0.1), ...turns(swept(40, [[76, 47], [70.6, 53.4], [65.2, 50], [56, 41.4], [45.6, 35]]), 1)],
  21: [...sides(40), one(1, [[35, 11], [28.6, 25], [25.4, 42]], 7.4, 0.1), ...turns(swept(36, [[75.4, 50], [70, 47.6], [57, 43], [43, 39.4]]), 1)],
  // おでこ出し: まん中の分け目から、生えぎわに沿って横・うしろへ流す
  22: [
    ...sides(40), ...comb(HAIRLINES[22], [0, 1], [0], { part: 0.9 }),
    // 束の根もとは分け目の線そのもの（丸く切れた先を見せない）。左右 1 本ずつを、髪の地の紙へ重ねる（下にもう 1 本置くと、2段の屋根・フォークの先・色だけの帯に見える）。まん中では生えぎわまで下り、こめかみへ向けて離れる（生えぎわを囲む1本の帯＝ヘアバンドに見せない）。影は髪の上だけ
    { ...pairOf(1, 'M50.7 8 C66 8 78.4 24 76.4 46 C74.6 39 69 33.4 61 30.4 C57.4 29.4 54 29.4 50.7 29.4 Z'), lift: 0.7, within: above(whole(HAIRLINES[22])) },
  ],
  24: [...sides(45), ...parted([[64, 25, 74.6, 48.6], [58.6, 28, 64.6, 43]], [1, 0]), both(1, [[53.2, 9], [54.6, 25], [57.2, 42]], 6.4, 0.1, 0.5)],
  26: [
    ...overSide([SIDE_SHORT_CAST, SIDE_SHORT, RIM_SHORT], SHORT_TUFTS),
  ],
  27: [...fringe((x) => 39.4 + ((x - 32) / 40) * 5.6, { seen: [ROUND_IN, 26] }), { tone: 0, d: `${SIDE_OUT} C73.2 53.4 72 51.4 71.5 48.6 L71.2 45 L74.4 42 L77 39 L75.6 26 Z ${flip(roundCast(40.3))}` }, { tone: 0, d: `${SIDE_R} ${flip(sideRound(40.3))}`, lift: 0 }, RIM],
  29: [...fringe(() => 48.2), ...sides(48.2)],
  // センターパート: 分け目から左右へ分かれて、ほお骨まで弧で下りる長い前髪（curtain）
  31: [...sides(47), ...curtain(CURTAIN_TIP)],
  // コンマヘア: 右の毛先だけが、内へ巻く。左は横へ流す
  32: [
    ...sides(40),
    one(1, [[40, 11], [31.6, 25], [26.6, 41]], 8, 0.12),
    one(0, [[43, 17], [61, 20], [74, 33], [76, 46]], 9, 0.2),
    one(1, [[41, 17], [57, 21], [69, 31], [72.4, 41], [69.8, 48.6]], 8.6, 0.06),
    one(0, [[40, 21], [51, 27.4], [60, 34.6], [63, 41.6]], 7.6, 0.1),
  ],
  // 顔まわり: 額の毛先と、ほおに沿って下りる毛束（FACE_LOCK）
  33: overSide([FACE_LOCK, RIM], tufts([28.4, 42.4], [[37.2, 45, 0, 38.6, 39.6], [47, 43.2, 2, 49, 36], [57.6, 43.8, 2, 58.8, 38.4], [68, 45.8, 0, 71.8, 43.4]], { temple: [[76, 45.4], [73, 44.6]] }), [LOCK_TOP, RIM]),
};
FREE[7] = [...sides(44.6), ...FREE[6].slice(3).map(flipSheet)];
FREE[28] = FREE[10].map(flipSheet);
// かぶり物の下専用のアシメ（わけは hatFringe.ts の ASYM_WORN）。流れの始まりの短い毛先は、ふちから小さなとげに見えるので描かない
FREE[ASYM_WORN] = [...sides(40), one(1, [[37, 11], [29.6, 25], [25.6, 42]], 8, 0.1), ...turns(swept(38, [[76, 46], [70.2, 49.6], [64.6, 48.4]]), 1)];
// はね毛の、頭の上にのる分（根もと）をいちばん手前に（毛束の切り口で切れない）
//   まん中の毛束ははね毛と同じ色にして、影なしでつなぐ
FREE[23] = [...fringe(ROUND_Y), ...sides(45), { tone: 0, d: AHOGE, lift: 0 }];
// ツイストパーマ: 毛束の境の線が左右に波うち、先は同じ側へくるんと曲がる
FREE[34] = overSide(sides(40), tufts([28.4, 42], [[36.8, 45.6, 0, 38.2, 35.4], [40.8, 43.2, 1, 47, 38], [54.2, 46.8, 0, 55.8, 34.4], [58, 43.8, 2, 64.2, 38], [69.2, 46.2, 0, 71.8, 43.2]], { wavy: 1.5, temple: [[75, 46], [73, 44.8]], end: curlEnd([1, -1, 1, -1, 1]) }));
// かきあげ: 生えぎわから立ち上げて、上を通って右へ長く流す
FREE[35] = [
  ...sides(40),
  // 分け目（線の 4/7）から左は1枚で左のもみあげまで（左右の生えぎわが分け目の 1点で合う）
  ...comb(HAIRLINES[35], [1, 4 / 7, 0], [0, 0], { drift: [0.022, 0.003], even: false, len: 34 }), ...locks(HAIRLINES[35], COMB_LOCKS[35]),
];
