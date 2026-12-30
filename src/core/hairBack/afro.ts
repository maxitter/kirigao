/**
 * 役割: アフロ（雲の形に切った紙2枚。深くかぶる帽子の下では、帽子の高さから山を数え直す）
 * 入出力: AFRO … 髪型の番号 → 紙を作る関数（style.ts の Styles）。座標は髪の座標。帽子の高さごとの形は、覚えて使い回す
 */
import { flat, line, soft } from '../geom.ts';
import { whorl } from './curly.ts';
import { r2 } from './strands.ts';
import type { Styles } from './style.ts';

/** 雲の形に切った紙のふちの 1区間: 行き先 (x, y) と山の高さ h（0 はまっすぐ） */
type Hill = readonly [x: number, y: number, h: number];
/**
 * 山の連なり（雲の形に切った紙のふち）: はじめの点から、区間ごとに円弧の山（高さ h。時計回りで外へふくらむ。弦の半分より高くしない＝半円まで）か、まっすぐな線（h = 0）でつなぎ、はじめの点へまっすぐ閉じる。
 *   まっすぐな所は、顔・帽子のうしろにかくす（見える所に置かない）
 */
function scallops(start: readonly [number, number], hills: readonly Hill[]): string {
  let [px, py] = start;
  let d = `M${r2(px)} ${r2(py)}`;
  for (const [x, y, h] of hills) {
    if (h === 0) d += ` L${r2(x)} ${r2(y)}`;
    else {
      const half = Math.hypot(x - px, y - py) / 2;
      const r = (half * half + h * h) / (2 * h);
      d += ` A${r2(r)} ${r2(r)} 0 0 1 ${r2(x)} ${r2(y)}`;
    }
    [px, py] = [x, y];
  }
  return `${d} Z`;
}
/** 山の大きさのばらつき（1 がふつうの大きさ）。同じ山を規則正しく並べると、花びら・レースのふちに見える */
const UNEVEN = [1.1, 0.78, 1.24, 0.92, 1.16, 0.74, 1.06, 1.22, 0.82, 1.14, 0.9, 1.2, 0.76];
/** 角度 a0 から a1 まで、count 個の山を並べる谷の角度（count + 1 個）。from を渡すと、山の大きさを UNEVEN の from 番目からばらつかせる */
function fan(a0: number, a1: number, count: number, from?: number): number[] {
  const size = Array.from({ length: count }, (_, k) => (from === undefined ? 1 : UNEVEN[(k + from) % UNEVEN.length]));
  const whole = size.reduce((a, b) => a + b, 0);
  let sum = 0;
  return [a0, ...size.map((v) => a0 + ((a1 - a0) * (sum += v)) / whole)];
}
/**
 * アフロ: 雲の形に切った紙を2枚重ねる（奥の紙の山が、手前の紙の山の間からのぞく）。
 *   画面ではほぼまん丸（髪の座標は縦が1.17倍に写るので、縦の半径を小さくする）。中心はおでこの高さ。山の谷は、だ円（山のてっぺんの半径 rx・ry より h だけ内）の上に置く。
 *   下は耳のうしろで終わる（顔をぐるりと囲まない）: だ円の上の終わりの谷（奥の紙は高さ AFRO_LAST_Y ＝ 耳の上のはしの少し上）から、細かい山（behindEar。帽子の下は終わりの山1つ）で耳のうしろを通り、顔のうしろの点 end で終わる。
 *   end は、どの輪郭でも顔の紙のうしろ・耳と顔がはなれる所（耳たぶの内側のすき間）より上。左右の end はまっすぐつなぐ（顔のうしろ）。
 *   耳の下・ほおの横・耳たぶとほおの間には、髪を出さない（ぐるりと1周の雲にすると、あごの細い輪郭で、耳の下からほおに沿って髪が細く見える＝もみあげ・あごひげに見える）。
 *   end は髪の座標で、右の点の「まん中からの幅 dx・高さ y」（枠の座標で、奥の紙は幅 19.5・高さ 51.5／手前の紙は幅 20・高さ 47.5）
 */
const AFRO_ENDS = [{ dx: 19.6, y: 54.8 }, { dx: 20.1, y: 51.4 }] as const;
const AFRO_SHEETS = [
  { cy: 38.5, rx: 41, ry: 34.6, h: 2.6, end: AFRO_ENDS[0] },
  { cy: 38.3, rx: 36.6, ry: 30.6, h: 2.5, end: AFRO_ENDS[1] },
] as const;
/** 深くかぶる帽子の下のアフロ: 帽子に押さえられて小さく、山は大きく少なく（帽子の横で髪を切る弧に、山を1つちょうど合わせる。細かい山は、弧がななめに切ってとがる） */
const AFRO_PRESSED = [
  { cy: 38.5, rx: 37.5, ry: 31.5, h: 3.6, end: AFRO_ENDS[0] },
  { cy: 38.3, rx: 33.2, ry: 27.5, h: 3.4, end: AFRO_ENDS[1] },
] as const;
type AfroSheet = (typeof AFRO_SHEETS)[number] | (typeof AFRO_PRESSED)[number];
/** 山1つの角度のめやす（1周で 26 山。細かい縮れが1つの大きな丸にまとまって見える。山を大きくすると、巻き毛の玉＝パーマに見える） */
const AFRO_STEP = (2 * Math.PI) / 26;
/** 帽子の下では1周で 16 山 */
const AFRO_PRESSED_STEP = (2 * Math.PI) / 16;
/** 奥の紙の、だ円の上の終わりの谷の高さ（髪の座標。枠の座標で 45.1 ＝ 耳の上のはしの少し上） */
const AFRO_LAST_Y = 49.3;
/** アフロの形 */
interface AfroMade {
  sheets: readonly [string, string];
  /** 山に刷るうず（紙ごとに1つのパス。1つも置けない紙は空） */
  whorls: readonly [string, string];
}
/** 紙 s の終わりの谷（角度 a）から顔のうしろの点 b まで: だ円に沿ってもう1つ下り、耳のうしろを回る、細かい山の列（大きな山1つで入ると、そこだけなめらかな線に見える） */
const behindEar = (s: AfroSheet, a: number, b: Hill): Hill[] => {
  const [x, y] = [50 + (s.rx - s.h) * Math.cos(a + 0.14), s.cy + (s.ry - s.h) * Math.sin(a + 0.14)];
  return [[x, y, 1.7], [(x + b[0]) / 2 + 0.6, Math.max(y, b[1]) - 0.2, 1.6], [b[0], b[1], 1.6]];
};
/** 前に作った形（帽子の高さごと） */
const afroMade = new Map<number | null, AfroMade>();
/**
 * アフロの紙2枚（奥・手前）の形。hatY は、深くかぶる帽子が髪を切る高さ（髪の座標。帽子なし・深くかぶらないかざりは null）。
 *   帽子なし: 左の耳のうしろから、上を回って、右の耳のうしろまで山を並べる。
 *   帽子の下: 山を、切る高さ hatY から数え直す。奥の紙は、左右とも高さ hatY に谷を置き、そこから耳のうしろまで山を並べる（山の大きさは帽子なしとほぼ同じ）。
 *     帽子の横で髪を切る弧（hatSide.ts。帽子の角から HAT_SIDE_DROP だけ下りる）が、ちょうど1つ目の山の上の半分に重なる
 *     （帽子なしの雲のままだと、弧が山をななめに切って、とがった角が帽子の横に出る）。高さ hatY より上はまっすぐ閉じる（帽子と切り抜きにかくれる）
 *   手前の紙は、どちらも山を半分ずらす（上のはしは、半分先へのばして帽子の下へ）
 */
function afro(hatY: number | null): AfroMade {
  let made = afroMade.get(hatY);
  if (!made) {
    const [outer, inner] = hatY === null ? AFRO_SHEETS : AFRO_PRESSED;
    const angle = (y: number) => Math.asin(Math.max(-0.9, Math.min(0.9, (y - outer.cy) / (outer.ry - outer.h))));
    const last = angle(AFRO_LAST_Y);
    /** 角度の列を、紙 s の谷の点（山の高さつき）にする */
    const valleys = (s: AfroSheet, angles: readonly number[]): Hill[] => angles.map((a, i) => [50 + (s.rx - s.h) * Math.cos(a), s.cy + (s.ry - s.h) * Math.sin(a), i && hatY === null ? s.h * Math.min(1.15, Math.max(0.85, (a - angles[i - 1]) / AFRO_STEP)) : s.h]);
    /** 紙 s の終わりの点（右は終わりの山で入る・左はまっすぐつなぐ先） */
    const ends = (s: AfroSheet): [Hill, Hill] => [[50 + s.end.dx, s.end.y, s.h], [50 - s.end.dx, s.end.y, 0]];
    const path = ([first, ...rest]: Hill[]) => scallops([first[0], first[1]], rest);
    /** 山のまん中にうずを刷る（前髪のくるくるとそろえる）。帽子の下の大きな山だけ・はしの山はのぞく。帽子なしのアフロは、細かい縮れで 1巻きずつは見えないので刷らない（刷るとパーマに見える） */
    const spots = ([, ...hills]: Hill[]) =>
      hills.slice(1, -1).flatMap(([x, y, h], i) => {
        const [px, py] = hills[i];
        const chord = Math.hypot(x - px, y - py);
        const [mx, my] = [(x + px) / 2, (y + py) / 2];
        const out = (h * 0.15) / Math.hypot(mx - 50, my - 38.4);
        return h === 0 || chord < 11 || hatY === null || Math.min(y, py) < hatY + 6 ? [] : [whorl(mx + (mx - 50) * out, my + (my - 38.4) * out, chord * 0.34, i % 2 ? 1 : -1)];
      }).join(' ');
    let hills: readonly [Hill[], Hill[]];
    if (hatY === null) {
      const span = Math.PI + 2 * last;
      const count = Math.round(span / AFRO_STEP);
      const half = span / count / 2;
      // 左の end から、耳のうしろの細かい山 → 山の列 → 耳のうしろの細かい山で右の end へ（閉じる辺は顔のうしろ）
      const whole = (s: AfroSheet, angles: readonly number[]): Hill[] => {
        const [endR, endL] = ends(s);
        const row = valleys(s, angles);
        const tail = behindEar(s, angles[angles.length - 1], endR);
        // 左は右の点の反転（並びは逆に。山の高さは、入ってくる先の点が持つ）
        return [endL, ...tail.slice(0, -1).reverse().map(([x, y], i): Hill => [100 - x, y, tail[tail.length - 1 - i][2]]), [row[0][0], row[0][1], tail[0][2]], ...row.slice(1), ...tail];
      };
      hills = [whole(outer, fan(Math.PI - last, 2 * Math.PI + last, count, 0)), whole(inner, fan(Math.PI - last + half, 2 * Math.PI + last - half, count - 1, 5))];
    } else {
      const from = angle(hatY);
      const count = Math.max(1, Math.round((last - from) / AFRO_PRESSED_STEP));
      const half = (last - from) / count / 2;
      // 右: 切る高さから山の列 → 終わりの山で end へ。左の end へまっすぐ渡り、終わりの山 → 山の列で切る高さへ
      const sides = (s: AfroSheet, shift: number): Hill[] => {
        const [endR, endL] = ends(s);
        return [...valleys(s, fan(from - shift, last - shift, count)), endR, endL, ...valleys(s, fan(Math.PI - last + shift, Math.PI - from + shift, count))];
      };
      hills = [sides(outer, 0), sides(inner, half)];
    }
    made = { sheets: [path(hills[0]), path(hills[1])], whorls: [spots(hills[0]), spots(hills[1])] };
    afroMade.set(hatY, made);
  }
  return made;
}

/** アフロ */
export const AFRO: Styles = {
  18: ({ c, alt, hatY }) => {
    const { sheets: [outer, inner], whorls } = afro(hatY);
    return { behind: [soft(outer, alt), soft(inner, c)], tail: whorls.flatMap((d, i) => (d ? [flat(line(d, i ? alt : c, 1))] : [])), over: [] };
  },
};
