/**
 * 役割: かぶり物の下の前髪の組み立て（純粋な計算）。「しまう」「借りる」「おさえる」と決まった組（pattern/worn.ts）の、前髪の層の図形を作る。
 *   決まり B: 前髪をしまった組で、かぶり物の下・耳の前に見える髪は、前髪の種類によらず次のどれかと同じ絵（前髪ごとにちがう切れはしを残さない）。
 *     lock … ふつうの髪: 耳の前へまっすぐ下りるもみあげ（オールバック・ベリーショートなど、おでこを出す髪と同じもみあげ。横をおろしたうしろ髪とは、同じつなぎの紙でつなぐ）
 *     curl … 巻いた髪: 小さい巻きがつながって耳の前へ下がる1つのかたまり（CURL_SIDE）。くるくるの前髪でも、まっすぐなうしろ髪が顔の横に下りている時は lock
 *     crop … 頭に沿う短い髪（坊主・ツーブロック・ソフトモヒカン）: 頭に貼った髪の面だけ（形とかぶり物の大きさは坊主と同じ。色はその髪の横の色 ＝ 帽子をかぶっても髪の濃さ・長さが変わらない）
 *   はちまき（帯の上に髪が見えている）の「しまう」は、帯のまん中で分ける: 上はその前髪の毛束（毛束の間・分け目の小さな肌は髪でうめる）・下は lock / curl のもみあげだけ。おでこを出す髪（brow）は、帯の上のおでこの肌をうめない。うめる時は、毛束の根もとを帯の中まで下ろす（髪の中に生えぎわの弧・額の毛の線を残さない）
 *   相手の番号は見ない: 前髪・うしろ髪・かぶり物の性質は、札（pattern/wornData.ts の hair・WORN_BACKS・HAT_SITS、pattern/sideData.ts の thin）で受け取る
 * 入出力: hiddenAs(front, back) → 'lock' | 'curl' | 'crop'（どのもみあげにするか）
 *   underHat(face, tuck, c, layer, flow, low?, cradle?) → Under | undefined（作り直す物が無い組は undefined＝draw.ts は今までどおり描く）
 *     face … 描く顔（pairs.ts の wornFace のあと）/ tuck … おさめ方（hatFringe.ts の Tuck） / c・layer … 髪の色・毛束の明るい色
 *     flow(kind) … その前髪の毛束の紙（hairFlow.ts の frontFlow。横をおろしたうしろ髪とのつなぎ・厚みは draw.ts が決めて渡す）
 *     low … ツーブロックの上の髪を低い形で描く（hairFront.ts の low。draw.ts が決めて渡す）
 *     cradle … 頭の上の玉の左右へ立つ毛を分ける並び（pattern/topStand.ts の rowFor。はちまき・王冠の上にも、玉の手前に毛先を立てない。0 = いつもの並び）
 *   Under: kind … 描く前髪の番号（輪郭・刈った面・帽子の大きさはこれで決まる）/ front … 前髪の土台の層 / on … 土台の毛束の層 / free … 毛先の層
 *     shaved … 刈った面だけ別の前髪の物にする番号 / tone … 刈った面の色だけこの前髪の物にする番号 / masks … 毛束・毛先の層の切り抜く形（髪の座標）。無い層はいつもの切り抜き。土台（front）は切り抜かずに、図形の点を線で止める（trim。いちばん上の高さ・点検が土台の形をそのまま読む）
 */
import { fill, flat, line, pathPoints, type Shape } from './geom.ts';
import type { Face } from './code.ts';
import type { Tuck } from './hatFringe.ts';
import { coversEars, hasSides } from './hairBack.ts';
import { BALLS, seatFront, seatOf } from './hairBack/buns.ts';
import { CAP_Y, cradleCap, cradled, front, frontCap, shaved } from './hairFront.ts';
import { HACHIMAKI, TIARA } from './hats.ts';
import { CURLY_BACKS, CURLY_FRONT, SLICK_FRONT } from './pairs.ts';
import { INK, WHITE } from './palette.ts';
import { endOf } from './pattern/side.ts';
import { HAT_SITS, WORN_BACKS, WORN_FRONTS, type WornBack, type WornFront } from './pattern/wornData.ts';

export interface Under {
  kind: number;
  front?: Shape[];
  on?: Shape[];
  free?: Shape[];
  shaved?: number;
  tone?: number;
  masks?: Partial<Record<'hairFrontFlow' | 'hairFrontFree', Shape>>;
}
type Flow = { on: Shape[]; free: Shape[]; hold: Shape[]; deep?: Shape[] };

/** 絵を借りる前髪の番号: 坊主（頭に貼った髪の面）・みじかい（ふつうのもみあげと頭の丸み）・短いぱっつん（下のふちがはちまきの帯の中にかくれる）。巻き毛は CURLY_FRONT・とかした横の髪は SLICK_FRONT（pairs.ts） */
const [CROP, PLAIN, FULL] = [1, 2, 4];
const frontOf = (kind: number): WornFront | undefined => (WORN_FRONTS as readonly WornFront[])[kind];
const backOf = (kind: number): WornBack => (WORN_BACKS as readonly WornBack[])[kind];
/** みじかいの毛先の紙のうち、はじめの3枚がもみあげ（影・本体・ふち。hairFlow.ts の sides） */
const SIDE_SHEETS = 3;

export type Hidden = 'lock' | 'curl' | 'crop';
export function hiddenAs(kind: number, back: number): Hidden {
  // ソフトモヒカンの横は、頭に貼った髪の面（髪と同じ色）。しまっても、帽子なしと同じ横の髪を見せる（ふつうのもみあげに替えると、帽子をかぶった時だけ髪がのびて頭が大きく見えた）
  //   頭に貼った面は、横に髪のあるうしろ髪ではかくれる（pairs.ts の hidesShavedSide）
  if (shaved(kind, WHITE, INK).length > 0 && !hasSides(back)) return 'crop';
  // 巻き毛のもみあげは、横にまっすぐな髪が下りていない時だけ（まっすぐな長い髪の上に、巻き毛の小さい房が1つ貼りついて見える）
  return CURLY_BACKS.includes(back) || (frontOf(kind)?.hair === 'curl' && !coversEars(back) && backOf(back) !== 'tucked') ? 'curl' : 'lock';
}

const r2 = (v: number) => Math.round(v * 100) / 100;
/** 耳の前へ下がる巻き毛（右。髪の座標）: [x, y, 半径, うずの向き（0 はうず無し）]。ふつうのもみあげと同じ幅・同じ長さの中に、大きさのちがう巻きを2列につめる（玉を1列につながない） */
const CURL_SIDE: readonly (readonly [number, number, number, -1 | 0 | 1])[] = [
  [74.4, 34.6, 5, 0], [76.4, 38.6, 3.4, 0], [73.2, 40.8, 3.5, -1], [76.7, 43.8, 3.3, 1], [73.8, 46.4, 3.2, -1], [76, 49.4, 2.9, 1], [74.6, 51.6, 2.2, 0],
];
/** 髪の座標の丸は画面でたてにのびるので、たてをこれだけつぶす */
const ROUND = 0.86;
const disc = (x: number, y: number, r: number) => `M${r2(x - r)} ${y} A${r} ${r2(r * ROUND)} 0 1 1 ${r2(x + r)} ${y} A${r} ${r2(r * ROUND)} 0 1 1 ${r2(x - r)} ${y} Z`;
/** 巻きの筋（外から内へ1回り弱の「の」の字） */
const curl = (x: number, y: number, r: number, side: 1 | -1) => {
  const at = (k: number, up: number) => `${r2(x + side * r * k)} ${r2(y + r * up * ROUND)}`;
  return `M${at(0.56, 0.3)} C${at(0.74, -0.3)} ${at(0.3, -0.66)} ${at(-0.1, -0.58)} C${at(-0.56, -0.5)} ${at(-0.62, 0.1)} ${at(-0.26, 0.28)} C${at(0, 0.4)} ${at(0.24, 0.16)} ${at(0.08, -0.04)}`;
};
/** もみあげの巻き毛: 左右・ぜんぶの巻きを1枚の紙に（1つのかたまりに見せる）。その上に巻きの筋を1本の線で。o: 1 = 下敷き・毛先を収める形に入れない印（見た目は不透明のまま）。from … まん中がこの高さより下の巻きだけ（はちまきの下。帯のはしの外へ出さない） */
export const curlSides = (c: string, layer: string, from = 0): Shape[] => {
  const curls = CURL_SIDE.filter(([, y]) => y > from);
  return [
    { k: 'p', d: curls.map(([x, y, r]) => `${disc(x, y, r)} ${disc(r2(100 - x), y, r)}`).join(' '), f: c, s: c, w: 0.4, o: 1, lift: 1.1 },
    { ...flat(line(curls.flatMap(([x, y, r, turn]) => (turn ? [curl(x, y, r, turn), curl(r2(100 - x), y, r, turn === 1 ? -1 : 1)] : [])).join(' '), layer, 0.9)), o: 1 },
  ];
};

// ---- 前髪の「上の輪郭」の切り抜き（hairFront.ts の frontCap と同じ考え: 上の輪郭より下ぜんぶ） ----
type Dot = readonly [number, number];
/** frontCap の上の輪郭の点（左 → 右） */
const topOf = (kind: number, full: boolean): Dot[] => {
  const cap = frontCap(kind, full);
  if (!cap || cap.k !== 'p') return [];
  const nums = cap.d.match(/L-?[\d.]+ -?[\d.]+/g) ?? [];
  return nums.slice(0, -3).map((s) => s.slice(1).split(' ').map(Number) as unknown as Dot);
};
/** 玉の左右へ分けた立つ毛の、上の輪郭の点 */
const cradleTop = (cradle: number): Dot[] => {
  const cap = cradleCap(cradle, true);
  return cap.k === 'p' ? pathPoints(cap.d, 12)[0].filter(([x, y]) => y <= CAP_Y && x > -60 && x < 160).map(([x, y]): Dot => [r2(x), r2(y)]) : [];
};
const yAt = (top: readonly Dot[], x: number): number => {
  for (let i = 1; i < top.length; i++) {
    const [[ax, ay], [bx, by]] = [top[i - 1], top[i]];
    if (x >= ax && x <= bx) return bx === ax ? Math.max(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax);
  }
  return CAP_Y;
};
/** 2つの上の輪郭の、低いほう */
const lower = (a: readonly Dot[], b: readonly Dot[]): Dot[] => a.map(([x, y]) => [x, r2(Math.max(y, yAt(b, x)))]);
const below = (top: readonly Dot[]): Shape => fill(`M-60 ${CAP_Y} L${top.map((p) => p.join(' ')).join(' L')} L160 ${CAP_Y} L160 210 L-60 210 Z`, '#000000');
/** 髪の紙のふちの線の半分（頭の丸みで切るとき、ふちの線を残す） */
const EDGE = 0.6;
/** 図形を高さの線で止める: 線をこえた点を、同じ x の線の上へ移す（切り抜いたのと同じ形）。辺は TRIM_STEP ごとに分けてから移す */
const TRIM_STEP = 1;
const trim = (s: Shape, to: (x: number, y: number) => Dot): Shape => {
  const turn = s.k === 'e' ? ((s.rot ?? 0) * Math.PI) / 180 : 0;
  const [rx, ry] = s.k === 'e' ? [s.rx, s.ry] : s.k === 'c' ? [s.r, s.r] : [0, 0];
  const loops = s.k === 'p' ? pathPoints(s.d, 12) : [Array.from({ length: 36 }, (_, i): Dot => {
    const [a, b] = [rx * Math.cos((i * Math.PI) / 18), ry * Math.sin((i * Math.PI) / 18)];
    return [s.x + a * Math.cos(turn) - b * Math.sin(turn), s.y + a * Math.sin(turn) + b * Math.cos(turn)];
  })];
  // どの点も線をこえない図形は、元の曲線のまま
  if (loops.every((l) => l.every(([x, y]) => String(to(x, y)) === String([x, y])))) return s;
  const cut = loops.map((l) => {
    const edge = s.f ? [...l, l[0]] : l;
    const dots = edge.flatMap(([x, y], i): Dot[] => {
      if (!i) return [[x, y]];
      const [ax, ay] = edge[i - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / TRIM_STEP));
      return Array.from({ length: n }, (_, k): Dot => [ax + ((x - ax) * (k + 1)) / n, ay + ((y - ay) * (k + 1)) / n]);
    });
    return `M${dots.map(([x, y]) => to(x, y).map(r2).join(' ')).join(' L')}${s.f ? ' Z' : ''}`;
  });
  return { k: 'p', d: cut.join(' '), f: s.f, s: s.s, w: s.w, o: s.o, lift: s.lift, ...(s.k === 'p' && s.rule ? { rule: s.rule } : {}) };
};
/** 上の輪郭 top の中へおさめる。輪郭の横へ出た点は、輪郭のはしへ寄せる（つぶれた毛先を横の細い棒にしない）。こめかみより下はさわらない */
const under = (top: readonly Dot[]) => {
  const real = top.filter(([, y]) => y < CAP_Y - EDGE);
  const [[x0, y0], [x1, y1]] = [real[0], real[real.length - 1]];
  // 輪郭のはしの角より上はふちの線の太さだけ内へ、角より下は頭の横の線へなだらかにもどす
  const hold = (x: number, inset: number) => Math.min(x1 - inset, Math.max(x0 + inset, x));
  return (x: number, y: number): Dot => {
    if (y >= CAP_Y) return [x, y];
    const low = x < 50 ? y0 : y1;
    if (y >= low) return [hold(x, EDGE * (1 - (0.7 * (y - low)) / (CAP_Y - low))), y];
    const at = hold(x, EDGE);
    return [at, Math.max(y, yAt(top, at))];
  };
};
/** はちまきの帯のまん中の線（髪の座標）。前髪の毛束・土台はこの上だけに描く（帯の下に毛先・はしを出さない） */
const { half: BAND_HALF, y: BAND_Y, mid: BAND_MID } = HACHIMAKI;
const [BAND_L, BAND_R] = [r2(50 - BAND_HALF), r2(50 + BAND_HALF)];
const BAND_LINE = `L${BAND_R} ${BAND_Y} Q50 ${BAND_MID} ${BAND_L} ${BAND_Y}`;
const bandAt = (x: number): number => {
  const u = Math.min(1, Math.max(0, (x - BAND_L) / (BAND_HALF * 2)));
  return BAND_Y - 2 * u * (1 - u) * r2(BAND_Y - BAND_MID);
};
/** 帯の下のもみあげは、逆にこの線より下だけ（帯の上の毛束に重ねて、根もとの丸いはしを見せない）。ふつうの頭の輪郭より外へも出さない（つんつんの毛束は頭より広い） */
const belowBand = (kind: number): Shape => below(lower(topOf(kind, true), topOf(PLAIN, true)).map(([x, y]) => [x, r2(Math.max(y, bandAt(x)))]));
const aboveBand = (top: readonly Dot[]): Shape => fill(`M${BAND_L} ${BAND_Y} L${top.map((p) => p.join(' ')).join(' L')} ${BAND_LINE} Z`, '#000000');

/** ふつうの頭の丸み（ふちの線をふくむ） */
const dome = (): Dot[] => topOf(PLAIN, true).map(([x, y]) => [r2(x + Math.sign(x - 50) * EDGE), r2(y - EDGE)]);
/** 王冠の左右のふちのすぐ内（まん中から）。つんつんの毛束は、王冠の中から上へ出る物だけ残す（ふちにそった細いすじを残さない） */
const CROWN_HALF = r2(TIARA.half - 1);
/** 王冠の中から上へ出る毛束を描く所（王冠のすその少し上の高さ CROWN_MID より上・左右はふちの内）。下のはしは王冠にかくれる */
const CROWN_MID = r2(TIARA.foot - 2.2);
const inCrown = (top: readonly Dot[]): Shape => fill(`M${50 - CROWN_HALF} ${CROWN_MID} L${top.filter(([x]) => Math.abs(x - 50) <= CROWN_HALF).map((p) => p.join(' ')).join(' L')} L${50 + CROWN_HALF} ${CROWN_MID} Z`, '#000000');
/** 頭のまん中の上の玉の、丸い下がわの両すみ（玉のはばの中・この高さより下）を髪でうめる: 玉のはしが王冠の山の先（まん中から CROWN_TIP）にかかる大きな玉だけ。玉と山の先の間に、背景の小さな穴を残さない。玉の手前には出さない（髪の細い帯が見える） */
const [NEST_TOP, CROWN_TIP] = [15.2, 12];
/** 玉の紙との重なり（玉は少しふぞろいな丸） */
const NEST_IN = 0.5;
const nest = (back: number, own: number, cradle: number, c: string): Shape[] => (BALLS[back] ?? []).map((b, i) => {
  // 前髪に合わせて置いた玉（玉は、上のはしを止めて大きさを変える）
  const [dx, up, k] = seatOf(seatFront(back, own, cradle), i);
  return { x: b.x + dx, y: b.y - b.ry - up + b.ry * k, rx: b.rx * k, ry: b.ry * k };
}).filter((b) => Math.abs(b.x - 50) < b.rx && b.rx >= CROWN_TIP).flatMap((b) => [-1, 1].map((side): Shape => {
  const edge = Array.from({ length: 9 }, (_, i) => NEST_TOP + ((b.y + b.ry - NEST_TOP) * i) / 8).map((y) => `L${r2(b.x + side * (b.rx - NEST_IN) * Math.sqrt(Math.max(0, 1 - ((y - b.y) / b.ry) ** 2)))} ${r2(y)}`);
  const out = r2(b.x + side * b.rx);
  return { ...fill(`M${out} ${NEST_TOP} ${edge.join(' ')} L${out} ${r2(b.y + b.ry)} Z`, c), o: 1, lift: 0 };
}));
/** つんつんの土台から、王冠の中の柱（まん中から CROWN_HALF）だけを残す: 柱の外の上のふちは、ふつうの頭の丸みの内まで下げる */
const crownColumn = (x: number, y: number): Dot => {
  if (Math.abs(x - 50) <= CROWN_HALF) return [x, y];
  const at = Math.min(78, Math.max(22, x));
  return [at, Math.max(y, yAt(topOf(PLAIN, true), at) + EDGE)];
};
/**
 * とかし上げる・立てる前髪をかぶり物がおさえる時の、上の輪郭: 頭のてっぺんからこめかみまで、ふつうの前髪と同じ1本の丸い線（hairFront.ts の TOP）。下（こめかみ → 生えぎわ → こめかみ）はその前髪のまま。
 *   高く立てた上を線で切ると、切った所と横の線のさかいが耳の上で角になる（頭の横が箱の肩に見える）
 */
const CALM_TOP = ['M50 16.5 C67 16.5 79.5 28 79.2 43', 'C20.5 28 33 16.5 50 16.5 Z'] as const;
const calm = (kind: number, c: string): Shape[] =>
  front(kind, c, c, true).map((s) => {
    const low = s.k === 'p' ? /79\.2 43( ?C.*? 20\.8 43)/.exec(s.d) : null;
    if (s.k !== 'p' || !low) throw new Error(`calm: 前髪 ${kind} の 土台に こめかみの 点が 無い`);
    return { ...s, d: `${CALM_TOP[0]}${low[1]} ${CALM_TOP[1]}` };
  });
/** はちまきの下に描く巻き毛（まん中がこの高さより下） */
const BAND_CURL_Y = 40;
/** くるくる × 王冠: 王冠の上のふちから少しだけのぞくてっぺんの玉（まん中がこの高さ ＝ 山の間の谷の少し下より上）を描かない */
const CROWN_CURL_Y = r2(TIARA.dip + 2);

/** はちまきの下をかくれた前髪でうめる土台（下のふちが帯の中で終わる）。影なし */
const bandFill = (c: string): Shape[] => front(FULL, c).map((s) => ({ ...s, o: 1, lift: 0 }));
/** とかし上げた毛束の影を落とす紙（hairFlow.ts の comb）の浮き。帯の上のおでこを髪でうめる時は影なしにする（うめた髪の中に、生えぎわの弧が線で残らない） */
const COMB_LIFT = 0.6;
/** とかした毛束（hairFlow.ts の locks。根もとの点9つ → 先 → 根もと）の根もとを、帯の中のこの高さまでまっすぐ下ろす（髪の中に四角い切り口を残さない） */
const LOCK_FOOT = 43;
const LOCK_ROOT = /M(-?[\d.]+) (-?[\d.]+)(?: L-?[\d.]+ -?[\d.]+){7} L(-?[\d.]+) (-?[\d.]+) Q/g;
const calmRoot = (s: Shape): Shape =>
  s.lift === COMB_LIFT ? { ...s, lift: 0 } : s.k === 'p' && s.within && s.d.search(LOCK_ROOT) === 0 ? { ...s, within: undefined, d: s.d.replace(LOCK_ROOT, (_, ax: string, ay: string, bx: string, by: string) => `M${ax} ${ay} L${ax} ${LOCK_FOOT} L${bx} ${LOCK_FOOT} L${bx} ${by} Q`) } : s;
/** 立つ毛（hairFlow/spikes.ts）の根もと（生えぎわにそう点13こ → 閉じる）を、帯の中のこの高さまでまっすぐ下ろす */
const SPIKE_ROOT = / L(-?[\d.]+) -?[\d.]+(?: L-?[\d.]+ -?[\d.]+){11} L(-?[\d.]+) -?[\d.]+ Z$/;
/** 毛束の紙のうち立つ毛だけを、根もとを帯の中まで下ろして返す（いつもの並びの deep と同じ形） */
const deepSpikes = (list: Shape[]): Shape[] =>
  list.flatMap((s) => (s.k === 'p' && SPIKE_ROOT.test(s.d) ? [{ ...s, d: s.d.replace(SPIKE_ROOT, ` L$1 ${LOCK_FOOT} L$2 ${LOCK_FOOT} Z`) }] : []));
/** ツーブロックの帯の上のおでこをうめる髪（髪の座標）。上の髪ははばがせまいので、bandFill より内。下のふちは帯の中・上のふちは上の髪の中 */
const TWO_BROW = 'M31 30 L69 30 L72.6 41.8 Q50 39 27.4 41.8 Z';
/** うずの線（いくつもの渦を1本の線につないだ物）から、合う渦だけを残す */
const keepSwirls = (d: string, ok: (y: number) => boolean) => d.split(/ (?=M)/).filter((part) => ok(Number(part.split(' ')[1]))).join(' ');
const curlsWhere = (list: Shape[], ok: (y: number) => boolean): Shape[] =>
  list.flatMap((s): Shape[] => (s.k === 'e' || s.k === 'c' ? (ok(s.y) ? [s] : []) : s.k === 'p' && !s.f ? [{ ...s, d: keepSwirls(s.d, ok) }] : [s]));

export function underHat(face: Pick<Face, 'front' | 'hat' | 'back'>, tuck: Tuck | undefined, c: string, layer: string, flow: (kind: number) => Flow, low = false, cradle = 0): Under | undefined {
  if (!tuck) return undefined;
  const joined = coversEars(face.back);
  const own = face.front;
  const { hair } = frontOf(own) ?? {};
  const [band, ring] = [HAT_SITS[face.hat] === 'band', HAT_SITS[face.hat] === 'ring'];
  if (tuck.as !== undefined) return { kind: tuck.as };
  const stand = (wide: boolean) => (cradle ? cradled(cradle, c, wide) : undefined);
  const top = () => (cradle ? cradleTop(cradle) : topOf(own, true));
  const base = () => stand(joined) ?? front(own, c, layer, joined || endOf(own).thin === true, backOf(face.back) === 'frizz', low);
  if (tuck.hide) {
    const as = hiddenAs(own, face.back);
    // はちまき × 横を刈った髪: 上の髪は帯の上に見えていて、帯の下はもう刈った面だけ
    if (as === 'crop' && band) return { kind: own, front: [...base(), { ...fill(TWO_BROW, c), o: 1, lift: 0 }] };
    if (as === 'crop') return { kind: CROP, tone: own };
    const side = as === 'curl' ? curlSides(c, layer, band ? BAND_CURL_Y : 0) : joined ? flow(PLAIN).hold : flow(PLAIN).free.slice(0, SIDE_SHEETS);
    if (!band) return as === 'curl' ? { kind: CURLY_FRONT, front: side, on: [], free: [] } : { kind: PLAIN, on: [], free: side };
    const { on, free, deep } = flow(own);
    const fills = tuck.brow ? [] : bandFill(c);
    const sheets = hair === 'curl' ? [...fills, ...base()] : [...base(), ...fills];
    return { kind: own, front: sheets.map((s) => trim(s, (x, y) => [x, Math.min(y, bandAt(x))])), on: [...on, ...((cradle ? deepSpikes(free) : deep) ?? (tuck.brow ? free : free.map(calmRoot)))], free: side, masks: { hairFrontFlow: aboveBand(top()), hairFrontFree: belowBand(own) } };
  }
  if (tuck.press) {
    if (hair === 'curl') return { kind: own, front: curlsWhere(base(), (y) => y > CROWN_CURL_Y) };
    if (!ring) {
      const limit = dome();
      return { kind: own, on: [], front: base().map((s) => trim(s, under(limit))), masks: { hairFrontFree: below(lower(topOf(own, true), limit)) } };
    }
    const cap = frontCap(PLAIN, true) as Shape;
    // つんつん: 立った毛束は、王冠の中から上へ出る所だけ。王冠の下と横はオールバックと同じとかした髪（生えぎわが王冠でかくれるので、額へ落ちる毛・横の毛束のはしは描かない）。柱を先に、丸い土台を上に重ねる（柱の紙の影が、頭の横のふちの内がわに線で残らない）
    if (hair === 'spikes') return { kind: own, front: [...(stand(true) ?? front(own, c, layer, true)).map((s) => ({ ...trim(s, crownColumn), o: 1 })), ...(cradle ? nest(face.back, own, cradle, c) : []), ...calm(own, c)], on: flow(own).free, free: flow(SLICK_FRONT).free, masks: { hairFrontFlow: inCrown(top()), hairFrontFree: cap } };
    return { kind: own, on: [], front: calm(own, c), masks: { hairFrontFree: cap } };
  }
  return undefined;
}
