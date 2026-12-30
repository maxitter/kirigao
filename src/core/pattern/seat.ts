/**
 * 役割: 深くかぶらない物（留めるかざり・帯・王冠）を、前髪の形に合わせて置く。形から測った寸法と札（wornData.ts）だけで決める。番号の組は見ない（例外の表は無い。絵がおかしい時は、形・札・寸法のどれかを直す）。
 *   留めるかざり（pin）: いつもの場所にいちばん近い「留めてよい面」（seatFace.ts。まわりに髪が 1 以上残る所）へずらす
 *   帯・王冠のふちと生えぎわ（arch・ring）: ふちの下のまん中に見える髪が THIN より細い時は、生えぎわがかくれる所まで下げる（細い線を残さない）。それより太ければ、そのまま見せる
 *   王冠（ring）の大きさ: 下の角が髪の上のふちに重ならない時（てっぺんの低い髪）は、角が髪に CORNER 重なり、下に髪が THIN 残る、いちばん大きい大きさと高さにする
 *   帯のはし（hats.ts の BAND_ENDS がある物）: 髪の外のふちまで届かない・余る時だけ、はばを合わせる。帯の太さ・高さは変えない。
 *     現実の帯は頭の横のはしまで回ってうしろへ消える。髪の内がわでとがって終わると、前に貼った三日月に見える
 * 入出力: seatOf(kind, front, joined, crown, low?, bare?) → 帽子の座標での transform（いつもの置き方の内がわに足す）| undefined（そのまま置く）
 *     joined … 横をおろしたうしろ髪と重ねる / crown … うしろ髪の面が頭の上にある / low … 頭に沿う低い形の前髪（hairFront.ts の low）/ bare … 頭にじかにのせる大きさで置く（seatSpace.ts の BARE_M）
 *     同じ組は1回だけ測る
 *   hatPaper(h, bare, low) → その置き方で描く、かぶり物の紙（髪の無い頭・低い髪に合わせた形があれば、それ）
 *   faceOf・papersOf・pinIn・footSeen・isLine・cornerIn … 決まりが見ている寸法（点検 tests/pattern-seat.test.mjs も使う）
 */
import { headPath } from '../base.ts';
import { fill, sym, type Shape } from '../geom.ts';
import { frontFlow } from '../hairFlow.ts';
import { front as frontShapes, frontCap, hasTop, TOP } from '../hairFront.ts';
import { BAND_ENDS, hat as hatShapes, TIARA } from '../hats.ts';
import { INK } from '../palette.ts';
import { gridOf, HANG, pinFace, pinOf, pinRoom, pinShift, type Pin, type PinFace, type PinRoom } from './seatFace.ts';
import { ready } from './ready.ts';
import { edgeSpan, lineOf, type Mat, type Placed } from './seatLine.ts';
import { BARE_M, HAIR_M, HEAD_M } from './seatSpace.ts';
import { endOf } from './side.ts';
import { HAT_SITS } from './wornData.ts';

const r2 = (v: number) => Math.round(v * 100) / 100;
export const hatPaper = (h: ReturnType<typeof hatShapes>, bare: boolean, low: boolean): Shape[] => (low && h.lowFront) || (bare && h.bareFront) || h.front;

/** 置く相手の前髪（形が変わる条件ごと） */
export interface Hair {
  front: number;
  joined?: boolean;
  crown?: boolean;
  low?: boolean;
}
/** ふつうの前髪（みじかい）。かざりのいつもの場所は、この髪の上に合わせてある */
const PLAIN: Hair = { front: 2 };
/** 横をおろした髪と重ねる時と、うすい髪は、ほかの前髪と同じ厚み（draw.ts の thick） */
const thickOf = ({ front, joined = false }: Hair) => joined || endOf(front).thin === true;
const massOf = (h: Hair): Placed => [frontShapes(h.front, INK, INK, thickOf(h), false, h.low), HAIR_M];
/** 前髪の紙: 土台・下敷き（同じ形を頭の大きさで敷いた紙）・毛先。刈った面は、髪に数えない */
export const papersOf = (h: Hair): Placed[] => {
  const mass = massOf(h);
  return [mass, [mass[0].filter((s) => s.o === undefined), HEAD_M], [frontFlow(h.front, INK, INK, false, 0, thickOf(h)).free, HAIR_M]];
};
export const HEAD: Placed = [[fill(headPath(0), INK)], HEAD_M];
/** うしろ髪の、頭の上の面（どの髪型も、外のふちは前髪の TOP と同じ） */
export const DOME: Placed = [[fill(sym(`${TOP} L50 43`), INK)], HAIR_M];

const kept = new Map<string, unknown>();
/** 1回だけ測る */
const once = <T>(key: string, make: () => T): T => {
  if (!kept.has(key)) kept.set(key, make());
  return kept.get(key) as T;
};

// ---- 留めるかざり ----
/** その前髪の、留める相手としての面（肌と背景の印） */
export const faceOf = (h: Hair): PinFace => once(`face ${h.front} ${h.joined} ${h.crown} ${h.low}`, () => {
  const [mass, fills, free] = papersOf(h);
  const hair = gridOf([mass, fills]);
  // 毛先は、土台の上の輪郭より下だけに描く（draw.ts と同じ切り抜き）
  const cap = frontCap(h.front, thickOf(h));
  if (cap) {
    const under = gridOf([[[cap], HAIR_M]]);
    gridOf([free]).forEach((v, i) => v && under[i] && (hair[i] = 1));
  }
  return pinFace(hair, once('head', () => gridOf([HEAD])), h.crown ? once('dome', () => gridOf([DOME])) : undefined);
});
const pinAt = (kind: number, m: Mat): Pin => pinOf(gridOf([[hatPaper(hatShapes(kind, INK), false, false), m]]));
const usualPin = (kind: number, bare: boolean): Pin => once(`pin ${kind} ${bare}`, () => pinAt(kind, bare ? BARE_M : HAIR_M));
/** 髪の外へ出てよい深さ: ふつうの髪の、いつもの場所でのはみ出しから。低い髪は 0（外のふちのかどから、はみ出して見える） */
const capOf = (kind: number, h: Hair) => (h.low ? 0 : once(`cap ${kind}`, () => HANG * pinRoom(usualPin(kind, false), faceOf(PLAIN)).hang));
/** かざりのまわりの寸法（dx・dy = 帽子の座標でのずらし）と、はみ出してよい深さ */
export const pinIn = (kind: number, h: Hair, bare = false, [dx, dy]: readonly [number, number] = [0, 0]): PinRoom & { cap: number } => {
  const m = bare ? BARE_M : HAIR_M;
  return { ...pinRoom(pinAt(kind, [m[0], 0, 0, m[3], m[4] + m[0] * dx, m[5] + m[3] * dy]), faceOf(h)), cap: capOf(kind, h) };
};
const pinSeat = (kind: number, h: Hair, bare: boolean): string | undefined => {
  const m = bare ? BARE_M : HAIR_M;
  const by = pinShift(usualPin(kind, bare), faceOf(h), capOf(kind, h));
  return by && (by[0] || by[1]) ? `translate(${r2(by[0] / m[0])} ${r2(by[1] / m[3])})` : undefined;
};

// ---- 帯・王冠 ----
/** 下のふちを見る所（枠の x） */
const MID_XS: readonly number[] = Array.from({ length: 17 }, (_, i) => 42 + i);
/** 王冠の下に髪が残るかを見る所（下の角までのはばの、この割合の中。角の外は、もみあげへ続く） */
const SPAN = 0.7;
/** ふちの下に見える髪の厚さがこれより細いと、線に見える（枠の座標） */
export const THIN = 2.1;
/** 王冠の下の角が、髪の上のふちに重なる深さ（枠の座標） */
export const CORNER = 2;
/** 下げる量・大きさのきざみ */
const [DROP_STEP, SIZE_STEP] = [0.2, 0.02];
const [DROP_END, SIZE_END] = [12, 0.7];

/** かぶり物の大きさ・高さの直し: まん中（x 50）を軸に k 倍・下へ drop（帽子の座標） */
interface Fit {
  k: number;
  drop: number;
}
const ASIS: Fit = { k: 1, drop: 0 };
const fitted = (m: Mat, { k, drop }: Fit): Mat => [m[0] * k, 0, 0, m[3] * k, m[4] + m[0] * 50 * (1 - k), m[5] + m[3] * drop];
/** ふちの下に見える髪の厚さ（xs ごと。枠の座標。生えぎわがふちにかくれていれば 0 より小さい） */
export const footSeen = (kind: number, h: Hair, bare = false, fit: Fit = ASIS, xs: readonly number[] = MID_XS): number[] => {
  const foot = lineOf([[hatPaper(hatShapes(kind, INK), bare, h.low === true), fitted(bare ? BARE_M : HAIR_M, fit)]], xs, 'low');
  return lineOf(papersOf(h), xs, 'low').map((y, i) => y - foot[i]);
};
/** 生えぎわがふちの下に出ているのが、これより少なければ見えない（枠の座標） */
const PEEK = 0.1;
/** まん中の生えぎわがふちの下に出ていて、しかも細い */
export const isLine = (seen: readonly number[]): boolean => seen[(seen.length - 1) / 2] > PEEK && seen.reduce((sum, v) => sum + Math.max(0, v), 0) / seen.length < THIN;
/** 王冠の下の角が、髪の上のふちより下へ重なる深さ（左右の浅いほう。枠の座標） */
export const cornerIn = (h: Hair, bare = false, fit: Fit = ASIS): number => {
  const m = fitted(bare ? BARE_M : HAIR_M, fit);
  const tops = lineOf([massOf(h), ...(h.crown ? [DOME] : [])], [-1, 1].map((side) => m[4] + m[0] * (50 + side * TIARA.half)), 'top');
  return m[5] + m[3] * TIARA.foot - Math.max(...tops);
};
const upTo = (v: number) => r2(Math.ceil(v / DROP_STEP - 1e-6) * DROP_STEP);
const ringFit = (kind: number, h: Hair, bare: boolean): Fit => {
  if (cornerIn(h, bare) >= 0) return ASIS;
  const m = bare ? BARE_M : HAIR_M;
  for (let k = 1 - SIZE_STEP; k >= SIZE_END; k = r2(k - SIZE_STEP)) for (let drop = 0; drop <= DROP_END; drop = r2(drop + DROP_STEP)) {
    if (cornerIn(h, bare, { k, drop }) < CORNER) continue;
    const half = m[0] * TIARA.half * k * SPAN;
    const xs = Array.from({ length: 17 }, (_, i) => 50 + ((i - 8) / 8) * half);
    if (footSeen(kind, h, bare, { k, drop }, xs).every((v) => v >= THIN)) return { k, drop };
    break;
  }
  return ASIS;
};
/** 帯・王冠を下げる量（帽子の座標） */
const dropOf = (kind: number, h: Hair, bare: boolean): number => {
  const seen = footSeen(kind, h, bare);
  return isLine(seen) ? upTo(Math.max(...seen) / (bare ? BARE_M : HAIR_M)[3]) : 0;
};

/** 帯のはしと髪の外のふちの差がこの中なら、そのまま置く（髪が外・帯が外）。広げるときは BAND_OVER だけ余分に（帯の上の肩の外に、髪が細くのぞかない） */
const [BAND_IN, BAND_OUT, BAND_OVER] = [0.2, 2, 0.2];
const bandFit = (kind: number, h: Hair, bare: boolean): [number, number] | undefined => {
  const ends = BAND_ENDS[kind];
  if (!ends) return undefined;
  const { y: [y0, y1], x: [left, right], knot } = ends;
  const [l, r] = edgeSpan([massOf(h), ...(h.crown ? [DOME] : []), ...(bare ? [HEAD] : [])], y0, y1, bare ? BARE_M : HAIR_M);
  const out = knot ? left - l : Math.max(left - l, r - right);
  if (out <= BAND_IN && out >= -BAND_OUT) return undefined;
  const over = out > 0 ? BAND_OVER : 0;
  const [a, b] = knot ? [l - over, right] : [l - over, r + over];
  const k = (b - a) / (right - left);
  return [r2(a - left * k), Math.round(k * 1000) / 1000];
};

const seatNow = (kind: number, h: Hair, bare: boolean): string | undefined => {
  const sit = HAT_SITS[kind];
  // 頭の上に髪の紙が無い前髪（なし・坊主）は、いつもの置き方で合わせてある
  if (sit === 'none' || sit === 'deep' || !hasTop(h.front)) return undefined;
  if (sit === 'pin') return pinSeat(kind, h, bare);
  const { k, drop } = sit === 'ring' ? ringFit(kind, h, bare) : ASIS;
  if (k !== 1) return `translate(${r2(50 * (1 - k))} ${drop}) scale(${k})`;
  const down = sit === 'band' ? 0 : dropOf(kind, h, bare);
  const wide = bandFit(kind, h, bare);
  if (wide) return `translate(${wide[0]} ${down}) scale(${wide[1]} 1)`;
  return down ? `translate(0 ${down})` : undefined;
};
export function seatOf(kind: number, front: number, joined: boolean, crown: boolean, low = false, bare = false): string | undefined {
  return once(`seat ${kind} ${front} ${joined} ${crown} ${low} ${bare}`, () => ready('seat', [kind, front, +joined, +crown, +low, +bare], () => seatNow(kind, { front, joined, crown, low }, bare) ?? null) ?? undefined);
}
