/**
 * 役割: かぶり物の下の前髪のおさめ方を、寸法（形から測った線）と札（wornData.ts）だけから決める。番号の組は見ない（例外の表は無い。絵がおかしい時は、形・札・寸法のどれかを直す）。
 *   深くかぶる帽子・はちまき: 前髪は「見せる」か「しまう」のどちらかだけ（中間の、点・すじ・細い帯・四角い窓を作らない）。
 *     見せる = おでこ全体（枠の x 30〜70・目より上）で、かぶり物の下のふちから下に見える髪が、次を全部満たす。足りない前髪は DROP_STEP きざみで DROP_MAX まで下げてよい。それでも足りなければしまう
 *       高さの平均が SHOW_TALL 以上 / 1つにつながっている（SHOW_SHARE）・おでこの SHOW_WIDE 以上のはば / まん中が分かれない前髪では、まん中も SHOW_MID 以上
 *     ななめに流れる専用の形（札 own）は、下げない。先へ行くほど長くなるので、高さの平均は FLOW_TALL でよい
 *     下げるのは 1.5 まで: それより下げると、横の毛先が耳を半分より多くかくす（点検 V2）
 *   頭の上の帯・王冠: 札のある前髪だけ、ふちとの寸法が札の場面に当たる時におさめる。頭の丸みの外を通るかぶり物では、外へ出る髪もおさえる
 * 入出力: tucksIn(m) → tuckOf(hat, front) → Tuck | undefined（undefined = 前髪をそのまま描く）
 *     m … 髪の座標 → 枠の座標の行列（draw.ts の HAIR_M）。帽子も前髪も、うしろ髪なし・いつもの置き方で測る
 *     測るのは、線1本につき1回だけ。同じ組には、いつも同じ物を返す（draw.ts の控えの鍵になる）
 *   seenOf(hem, line, drop) → Seen（見える髪の高さ・はば・つながり・まん中の高さ）/ shows(card, seen) → 見せてよいか / hemLine・frontLine … 測った線（枠の高さ。どちらも tucksIn が返す関数に付く。点検も使う）
 */
import { matOf } from '../bounds.ts';
import type { Shape } from '../geom.ts';
import { frontFlow } from '../hairFlow.ts';
import { front as frontShapes, hasTop, isFlatFront } from '../hairFront.ts';
import type { Tuck } from '../hatFringe.ts';
import { hat as hatShapes, hatCoversEars } from '../hats.ts';
import { INK } from '../palette.ts';
import { HAT_SITS, WORN_FRONTS, type WornFront } from './wornData.ts';
import { ready } from './ready.ts';
import { seatOf } from './seat.ts';
import { edgeLine } from './wornLine.ts';

/**
 * 見せるなら、これだけ見せる（枠の座標での、見える高さの平均）。これより短いと、ふち飾り・切れ残りに見える。
 *   点検（audit/hatRules.ts の決まり A）の 5 に、線の太さと画素の差のゆとり 0.3 を足した
 */
export const SHOW_TALL = 5.3;
export const FLOW_TALL = 4.5;
/** 見えるはばの下限（おでこの割合。せまいと、片がわだけの黒いかたまり・つめに見える）/ いちばん大きいかたまりの割合の下限 / まん中の高さの下限 */
export const SHOW_WIDE = 0.45;
export const SHOW_SHARE = 0.9;
export const SHOW_MID = 3.5;
/** これよりせまいすき間は、つながって見える（分け目の、影でうまるすき間。枠の座標） */
const GAP_OK = 1;
/** 測る所（枠の x）。おでこ全体を XS_STEP きざみ */
const XS_STEP = 0.5;
export const SHOW_XS: readonly number[] = Array.from({ length: 80 }, (_, i) => 30 + (i + 0.5) * XS_STEP);
/** 目の高さ（枠の座標）。これより下の髪（もみあげ）は数えない */
const EYE_Y = 56;
/** まん中の高さを測るはばの半分 */
const MID_HALF = 8;
export const DROP_STEP = 0.5;
export const DROP_MAX = 1.5;
/** 頭の上へ出る髪を測る所（枠の x）。王冠のはばの中 */
const TOP_XS: readonly number[] = Array.from({ length: 45 }, (_, i) => 28 + i);
const CENTER: readonly number[] = [50];
/** ふつうの頭の丸み（みじかい） */
const PLAIN = 2;
/** 帯・王冠のふちが、生えぎわをこれ以上かくせば「ふちが生えぎわにかかる」（枠の座標） */
const ROOT_HIDE = 1;
/** はね毛は、かぶり物の上にこれだけ出れば、はね毛と読める（枠の座標） */
const STUB = 9;
/** 頭の上を渡る帯から、これ以上高く出る髪は、立てた髪と読めるのでおさえない（枠の座標） */
const TOP_SHOW = 4;
/** 王冠の外へ出る髪がこれより低ければ、おさえずに、その分だけ前髪を下げる（LOWER_STEP きざみ） */
const [LOWER_MAX, LOWER_STEP] = [0.5, 0.25];

const HIDE: Tuck = { hide: true };
const HIDE_BROW: Tuck = { hide: true, brow: true };
const PRESS: Tuck = { press: true };
/** 札の無い前髪は、いちばん安全な側（しまう） */
const AWAY: WornFront = { worn: 'away' };
const labelOf = (front: number): WornFront => (WORN_FRONTS as readonly WornFront[])[front] ?? AWAY;

/** かぶり物の下に見える前髪 */
export interface Seen {
  /** いちばん大きいかたまりの、高さの平均・はば（おでこの割合）・見える髪の中での割合 */
  tall: number;
  wide: number;
  share: number;
  /** おでこのまん中の、高さの平均 */
  mid: number;
}
/** ふちから下に見える髪（前髪を drop だけ下げた時） */
export function seenOf(hem: readonly number[], line: readonly number[], drop = 0): Seen {
  const tall = hem.map((y, i) => Math.max(0, Math.min(EYE_Y, line[i] + drop) - y));
  const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
  let [best, run, gap]: [number[], number[], number] = [[], [], 0];
  for (const v of tall) {
    gap = v > 0 ? 0 : gap + XS_STEP;
    if (gap > GAP_OK) run = [];
    else if (v > 0) run.push(v);
    if (run.length > best.length) best = [...run];
  }
  const all = sum(tall);
  const mid = tall.filter((_, i) => Math.abs(SHOW_XS[i] - 50) < MID_HALF);
  return { tall: best.length ? sum(best) / best.length : 0, wide: best.length / hem.length, share: all ? sum(best) / all : 1, mid: sum(mid) / mid.length };
}
export const shows = ({ worn, open }: WornFront, { tall, wide, share, mid }: Seen): boolean =>
  worn !== 'away' && tall >= (worn === 'own' ? FLOW_TALL : SHOW_TALL) && wide >= SHOW_WIDE && share >= SHOW_SHARE && (worn === 'own' || open === true || mid >= SHOW_MID);
/** 見せるために下げる量。上限まで下げても足りなければ undefined（しまう） */
export function dropFor(card: WornFront, hem: readonly number[], line: readonly number[]): number | undefined {
  for (let drop = 0; drop <= (card.worn === 'own' ? 0 : DROP_MAX); drop += DROP_STEP) if (shows(card, seenOf(hem, line, drop))) return drop;
  return undefined;
}

export interface TuckOf {
  (hat: number, front: number): Tuck | undefined;
  /** かぶり物の下のふちの線（SHOW_XS での枠の高さ） */
  hemLine(hat: number): readonly number[];
  /** 前髪（帽子の下専用の形があれば、それ）の下のふちの線（SHOW_XS での枠の高さ） */
  frontLine(front: number): readonly number[];
}

export function tucksIn(m: readonly number[]): TuckOf {
  const measure = (shapes: readonly Shape[], xs: readonly number[], side: 'low' | 'top') => edgeLine(shapes, xs.map((x) => (x - m[4]) / m[0]), side).map((y) => y * m[3] + m[5]);
  /** 番号 → 測った線。1回だけ測る */
  const once = <T>(make: (kind: number) => T) => {
    const kept = new Map<number, T>();
    return (kind: number): T => {
      if (!kept.has(kind)) kept.set(kind, make(kind));
      return kept.get(kind) as T;
    };
  };
  const paper = (kind: number) => frontShapes(kind, INK);
  /** 頭をおおう紙（はね毛・うずなど、下敷きに入れない印の図形はのぞく） */
  const mass = (kind: number) => paper(kind).filter((s) => s.o === undefined);
  const hemLine = once((hat) => measure(hatShapes(hat, INK).front, SHOW_XS, 'low'));
  const frontLine = once((front) => {
    const kind = labelOf(front).own ?? front;
    return measure([...paper(kind), ...frontFlow(kind, INK, INK).free], SHOW_XS, 'low');
  });
  const hatTop = once((hat) => measure(hatShapes(hat, INK).front, TOP_XS, 'top'));
  const hatFoot = once((hat) => measure(hatShapes(hat, INK).front, CENTER, 'low')[0]);
  const hairTop = once((front) => measure(mass(front), TOP_XS, 'top'));
  const tuftTop = once((front) => measure(paper(front), TOP_XS, 'top'));
  const hairline = once((front) => measure(mass(front), CENTER, 'low')[0]);
  /** 髪が、かぶり物の上の線から出る高さ（いちばん高い所）。down = その前髪に合わせてかぶり物を下げた量 */
  const over = (hat: number, top: readonly number[], down = 0) => Math.max(...hatTop(hat).map((y, i) => y + down - top[i]));
  /** 頭の丸みの外（上）を通るかぶり物か */
  const onTop = once((hat) => over(hat, hairTop(PLAIN)) < 0);

  /** ふちの下: 見せる（下げる量）か、しまう */
  const below = (hat: number, front: number, hidden: Tuck): Tuck | undefined => {
    const card = labelOf(front);
    const drop = dropFor(card, hemLine(hat), frontLine(front));
    if (drop === undefined) return hidden;
    return card.own === undefined && !drop ? undefined : { ...(card.own === undefined ? {} : { as: card.own }), ...(drop ? { lift: -drop } : {}) };
  };
  /** 頭の上の帯・王冠 */
  const across = (hat: number, front: number, ring: boolean): Tuck | undefined => {
    const { stub, ear, root, hair } = labelOf(front);
    if (ear && hatCoversEars(hat)) return ear;
    if (stub && over(hat, tuftTop(front)) < STUB) return stub;
    if (root && hatFoot(hat) - hairline(front) >= ROOT_HIDE) return root;
    if (!onTop(hat) || (hair === 'curl' && !ring)) return undefined;
    const seat = matOf(seatOf(hat, front, false, false));
    const out = over(hat, hairTop(front), (seat?.[5] ?? 0) * m[3]);
    if (out <= 0) return undefined;
    if (!ring) return out < TOP_SHOW ? PRESS : undefined;
    return out <= LOWER_MAX ? { lift: -Math.round(out / LOWER_STEP) * LOWER_STEP } : PRESS;
  };
  const decide = (hat: number, front: number): Tuck | undefined => {
    // 髪の紙が無い前髪（なし・坊主）は、おさめる物が無い
    if (!hasTop(front)) return undefined;
    const sit = HAT_SITS[hat];
    if (sit === 'deep') return below(hat, front, HIDE);
    // 頭にぴったり沿う髪は、帯の上も下もそのまま見せる
    if (sit === 'band') return isFlatFront(front) ? undefined : below(hat, front, labelOf(front).brow ? HIDE_BROW : HIDE);
    return sit === 'arch' || sit === 'ring' ? across(hat, front, sit === 'ring') : undefined;
  };
  const kept = new Map<number, Tuck | undefined>();
  const tuckOf = (hat: number, front: number): Tuck | undefined => {
    if (!hat) return undefined;
    const key = hat * 1000 + front;
    if (!kept.has(key)) kept.set(key, ready('tuck', [hat, front], () => decide(hat, front) ?? null) ?? undefined);
    return kept.get(key);
  };
  return Object.assign(tuckOf, { hemLine, frontLine });
}
