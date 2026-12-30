/**
 * 役割: 首を包む服の形（タートルネック・学ラン・ジャージ・マフラー）。
 * 入出力: NECK_WRAP_WEARS = 服の番号 → 作る関数 (WearCtx) => Wear の表（6・7・10・17。どれも wrap: true を返す）
 */
import { fill, flat, line, soft, sym } from '../geom.ts';
import { r2 } from './round.ts';
import type { Wear } from './types.ts';
import { apart, BELOW, COAT, crease, GOLD, NAVY, onto, SHIRT } from './wearColor.ts';
import type { WearCtx } from './wearCtx.ts';
import { BUTTON_STEP, BUTTON_Y, buttons, COLUMN, type P, pair, up } from './wearPaper.ts';

/** 立ちえりの上のふちの高さ */
const STAND_TOP = 74.6;
/** ジャージの立ちえり。付け根は、首の横ではほぼたて・前で丸く回る（肩の2本線が、付け根に突き当たって入る。横に寝たふちだと、線の先がななめにそがれてとがる） */
const stand = (top: number) => sym(`M50 ${top} H60.3 L61.7 79.6 C61.9 82.8 57.4 84.9 50 84.9`);
/**
 * ジャージの肩から腕の線の通り道（外の線のまん中。右。3次の曲線2本）。えりの下から肩の線に沿って下り、肩の先で内へはなれて、袖の外側を紙の下のはしまで下りる
 *   枠のはし（x 100）・肩の紙のはし（101）からはなす: 肩の線と同じ間かくのまま腕へ下ろすと、外の線は枠の外へ消え、内の線だけが枠のはしに沿って、絵の枠線に見える。曲がり終わるのも枠の下（110）＝アイコンの中で枠と平行な線にしない
 */
const ARM: readonly (readonly [P, P, P, P])[] = [
  [[60.6, 80.9], [67.6, 81.5], [78.2, 84.7], [86.4, 89.8]],
  [[86.4, 89.8], [92.2, 93.4], [95, 100], [95, 110]],
];
/** 通り道から d だけ内を通る線（2本が同じ間かくのまま下りる） */
const armLine = (d: number) => {
  const at = ([x, y]: P) => `${r2(x)} ${r2(y)}`;
  /** 点 p から、a → b の向きに直角に d だけ内へ */
  const inward = ([x, y]: P, [ax, ay]: P, [bx, by]: P): P => { const len = Math.hypot(bx - ax, by - ay); return [x - ((by - ay) / len) * d, y + ((bx - ax) / len) * d]; };
  const bends = ARM.map(([p, a, b, q]) => {
    const [s, e] = [inward(p, p, a), inward(q, b, q)];
    const k = Math.hypot(e[0] - s[0], e[1] - s[1]) / Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { s, c: `C${at([s[0] + (a[0] - p[0]) * k, s[1] + (a[1] - p[1]) * k])} ${at([e[0] - (q[0] - b[0]) * k, e[1] - (q[1] - b[1]) * k])} ${at(e)}` };
  });
  const [x, y] = bends[0].s;
  return `M${at([x - 4, y - 0.39])} L${at([x, y])} ${bends.map((b) => b.c).join(' ')} V${BELOW}`;
};
/** 学ランのえり（右半分）。前の角は丸くしない（割れ目に白いカラーがのぞくと、あごの長い顔で、あごの先に白い三角だけが残る） */
const standHalf = (top: number) => `M50 ${top} H60.4 L61.2 80.8 Q56 82.4 50 82.4 Z`;
/** 学ランの白いカラーの見える太さ */
const LINER = 0.9;

/** マフラーの上の帯の下のふち（右下から左上へ） */
const SCARF_FOLD = 'M56.4 87 C49.6 83.6 42.4 81.8 35.8 81';
/** マフラーのたれのふさ（たれのはばいっぱい・下へ少し開く6本） */
const TAIL_FRINGE = Array.from({ length: 6 }, (_, i) => {
  const at = (t: number, y: number, open: number) => `${r2(54 + 12 * t + open * (t - 0.5))} ${r2(y - t)}`;
  const [a, b] = [i / 6 + 0.012, (i + 1) / 6 - 0.012];
  return `M${at(a, 105, 0)} L${at(b, 105, 0)} L${at(b, 111.6, 1.6)} L${at(a, 111.6, 1.6)} Z`;
}).join(' ');

/** タートルネック */
function turtleneck(k: WearCtx): Wear {
  const { plain, c, tuck } = k;
  // タートルネック: 首も体と同じ布・同じ色。ちがいは、折り返した下のふちの影と線だけ
  const y = r2(70.4 - tuck(70.4));
  return {
    ...plain,
    wrap: true,
    neckline: 'high',
    front: [up(fill(`M39.6 ${y} H60.4 L61.4 80 Q50 84 38.6 80 Z`, c), 1.2), flat(line('M38.9 79.9 Q50 83.7 61.1 79.9', crease(c), 0.5))],
  };
}

/** 学ラン */
function gakuran(k: WearCtx): Wear {
  const { plain, c, top, slip, jawEdges } = k;
  // 学ラン: 白いカラーがえりの上のふちから細くのぞく。えりは前で割れてホックでとめる。金ボタンは等間隔
  const lip = r2(STAND_TOP - LINER - slip(STAND_TOP - LINER));
  // 白いカラーは、首のはしで太さの全部が見える輪郭だけに出す（あごにほとんどかくれる輪郭では、両はしに白い切れはしが残る。えりをその分上げて、白を出さない）
  const liner = lip - jawEdges()[1] >= 0;
  const y = liner ? r2(lip + LINER) : lip;
  return {
    ...plain,
    wrap: true,
    neckline: 'high',
    on: [line(`M50 80 V${BELOW}`, crease(c), 0.8), fill(buttons(1.3, 50, [r2(BUTTON_Y - BUTTON_STEP), ...COLUMN]), onto(c, GOLD))],
    front: [...(liner ? [up(fill(`M39.9 ${lip} H60.1 L60.4 ${r2(y + 2.4)} H39.6 Z`, SHIRT), 0.5)] : []), up(fill(pair(standHalf(y)), top), 1), flat(line(`M50 ${r2(y + 0.3)} V82`, crease(top, 0.4), 0.6))],
  };
}

/** ジャージ */
function jersey(k: WearCtx): Wear {
  const { plain, ink, top, slip } = k;
  /** 立ちえりの形（立ちえりの服だけが作る） */
  const standUp = () => stand(r2(STAND_TOP - slip(STAND_TOP)));
  // ジャージ: 首から肩に沿い、袖の外側を下りる2本線（同じ間かくのままえりの付け根へ入る）・ファスナー（引き手つき）。えりは無地（途中で切れた横線は、切れこみに見える）
  return {
    ...plain,
    wrap: true,
    neckline: 'high',
    on: [line(pair(`${armLine(0)} ${armLine(2.2)}`), ink, 1.1), line(`M50 80 V${BELOW}`, ink, 0.8)],
    front: [up(fill(standUp(), top), 1), flat(line(`M50 ${r2(STAND_TOP - slip(STAND_TOP) + 0.7)} V86`, ink, 0.8)), up(soft('M49.5 87 H50.5 L50.8 90.4 H49.2 Z', ink, 0.6), 0.5)],
  };
}

/** マフラー */
function scarf(k: WearCtx): Wear {
  const { plain, c, top, tuck } = k;
  // マフラー: 首に巻いた2枚の帯。下の帯の上に、上の帯が左上から右下へななめに重なり、その右のはしの下からたれが出る。ふさはたれと同じ布で、はばいっぱい。上のふちのまん中（y 73.25）を、あごの下まで入れる
  const u = tuck(73.25);
  // マフラーの色に近いコートは、紺に替える（大きな面どうしなので、小さな飾りより近い色まで見分けられる）
  const coat = apart(c, COAT) >= 60 ? COAT : NAVY;
  const rise = `${r2(71 - u)} C44 ${r2(74 - u)} 56 ${r2(74 - u)} 61.6 ${r2(71 - u)}`;
  return {
    ...plain,
    wrap: true,
    body: coat,
    neckline: 'high',
    front: [
      up(soft(`M38.4 ${rise} C65.4 74.4 65.8 81 62 84.6 C56 89.8 44 90 38 85.6 C33.8 82.4 34.6 75.2 38.4 ${r2(71 - u)} Z`, c), 1.4),
      up(fill(TAIL_FRINGE, top), 0.6),
      up(soft('M55.6 84 L63.6 83.4 L65.8 105.6 L54.2 106.6 Z', top, 0.8), 1),
      flat(line(SCARF_FOLD, crease(c), 1.3)),
      up(soft(`M38.4 ${rise} C65.8 74.2 67 81.6 65 85.6 C63.6 88.4 60 88.8 56.4 87 ${SCARF_FOLD.replace('M56.4 87', '')} C34.2 78 35 73.8 38.4 ${r2(71 - u)} Z`, top), 1.4),
    ],
  };
}

export const NECK_WRAP_WEARS: ReadonlyMap<number, (k: WearCtx) => Wear> = new Map([[6, turtleneck], [7, gakuran], [10, jersey], [17, scarf]]);
