/**
 * 役割: おだんごの髪型と、前髪に合わせた玉の置き場所
 * 入出力: BUNS … 髪型の番号 → 紙を作る関数（style.ts の Styles）。座標は髪の座標
 *   topBun(c, swirl, seat)・seatOf(at, i?) → 頭のてっぺんの玉と、置き場所の番号 at の玉のずれ（ハーフアップも使う）
 *   BALLS … 頭の上に玉のある髪型 → 玉の寸法 / lineOf(front, cradle?) → 前髪の上のふちの線の控え（どちらも点検が読む）
 *   前髪の番号は、線を測る・立つ毛の並びを引く鍵に使うだけ。前髪ごとの例外は書かない（決まりは pattern/ の topSeat.ts・topStand.ts）
 *   cradleOf・seatFront・movesTuft・tuftBeside … hairBack.ts から外へ出す（意味は、その冒頭）
 */
import { fill, flat, oval, soft, sym, type Pt, type Shape } from '../geom.ts';
import { cradled, front, TUFTS } from '../hairFront.ts';
import { topLine, type TopLine } from '../pattern/topLine.ts';
import { ready } from '../pattern/ready.ts';
import { rangeOf, seatsOf, SMALL_BALL, type Ball, type Seat } from '../pattern/topSeat.ts';
import { rowFor, tuftTurn } from '../pattern/topStand.ts';
import { lock, NAPE, r2, type Rib } from './strands.ts';
import type { Styles } from './style.ts';

/**
 * おだんご: 丸めた毛の紙1枚 ＋ 巻いた毛のすじ2本。それだけ（紙を増やさない）。
 *   影を落とす紙は玉1枚だけ。すじは紙に刷った三日月（影なし）で、玉のふちに沿って同じ向きに巻く
 *   （小さな玉の中で紙を重ねると、影がにごってよごれに見える）。無地の丸（くまの耳・ぼんぼん・袋）に見せない。
 *   すじの三日月 [はじまりの角度, 終わりの角度, はじまりの半径, 終わりの半径, 太さの半分]: 角度は右が 0・上が -90・左が -180（度）。半径と太さは玉を 1 とする
 */
type Curl = readonly [from: number, to: number, r0: number, r1: number, half: number];
const CURLS: readonly Curl[] = [[-218, -28, 0.74, 0.68, 0.13], [-208, -18, 0.37, 0.34, 0.1]];
const CURL_STEPS = 8;
/** 玉の中のすじ: まん中 (x, y)・半径 rx, ry の玉に合わせる。turn = 巻きのあく向き（付け根の向き。下が 0・左が 90）/ side = -1 で左右逆（左右の対） */
const curls = (x: number, y: number, rx: number, ry: number, swirl: string, turn = 0, side: 1 | -1 = 1): Shape[] =>
  CURLS.map(([from, to, r0, r1, half]) => flat(fill(lock(Array.from({ length: CURL_STEPS + 1 }, (_, k): Rib => {
    const t = k / CURL_STEPS;
    const a = ((from + (to - from) * t + turn) * Math.PI) / 180;
    const r = r0 + (r1 - r0) * t;
    return [x + side * r * rx * Math.cos(a), y + r * ry * Math.sin(a), k % CURL_STEPS ? half * rx * Math.sin(Math.PI * t) : 0];
  })), swirl)));
/** 横・下に出る玉（付け根は別の紙。髪の座標は縦が1.17倍に写るので、ry をその分小さく渡すと画面で丸い） */
const bun = (x: number, y: number, rx: number, ry: number, c: string, swirl: string, turn: number, side: 1 | -1 = 1): Shape[] => [oval(x, y, rx, ry, c), ...curls(x, y, rx, ry, swirl, turn, side)];
/**
 * 頭のてっぺんのおだんご（おだんご・ハーフアップ）: 玉の下は頭の紙にかくれる。首・ゴム・はみ出す毛先は描かない（付け根は頭のうしろ。のぞかせると、ふたのつまみ・札・角に見える）。
 *   玉の色は頭の髪より少し奥の色（alt）を渡す: 同じ色だと、頭とつながったこぶに見える。玉の上は、一覧の絵の上のはし（枠の座標 -10）との間に 1 以上あける
 */
export const topBun = (c: string, swirl: string, [dx, up, k]: Seat): Shape[] => bun(50 + dx, 6.7 - up + 6.3 * k, 7.4 * k, 6.3 * k, c, swirl, 0);
/** 玉のいつもの場所からのずれ [右へ, 上へ, 大きさ]（髪の座標）。どの前髪でも、玉の下の 1〜3割だけが頭のうしろに入る（浅いと頭にのせたつまみ・深いと前髪のうしろの丸い物に見える） */
const SEAT_USUAL: Seat = [0, 0, 1];
/** ゆるおだんごの玉（looseBall を囲むだ円） */
const LOOSE_BALL: Ball = { x: 49.95, y: 13.75, rx: 12.35, ry: 7.05, way: 'up' };
/** おだんご2つの玉 [右, 左]（髪の座標） */
const PAIR: readonly Ball[] = [69.2, 100 - 69.2].map((x): Ball => ({ x, y: 16.4, rx: 7.2, ry: 6.15, way: 'out' }));
/** 頭の上に玉のある髪型 → その玉。玉の置き場所（pattern/topSeat.ts）も、前髪の立つ毛をよける範囲（pattern/topStand.ts）も、この寸法だけから決まる。頭の上に玉のある髪型を足す時は、ここに玉を書く（tests/pattern-top.test.mjs が、1つずつ点検する） */
export const BALLS: Readonly<Record<number, readonly Ball[]>> = { 15: [SMALL_BALL], 25: [SMALL_BALL], 34: [LOOSE_BALL], 16: PAIR };
const RANGES = new Map(Object.entries(BALLS).map(([kind, balls]) => [Number(kind), balls.map(rangeOf)]));
/** 前髪 front の立つ毛の並びの番号（hairFront.ts の STAND_ROWS）: うしろ髪 kind の玉が台に収まる並び。0 = いつもの並び */
export const cradleOf = (kind: number, front: number): number => rowFor(front, RANGES.get(kind) ?? []);
/** 頭のてっぺんに立つはね毛を、玉の横へ回す角度（度。0 = 玉にかからないので、そのまま） */
export const movesTuft = (kind: number, front: number): number => tuftTurn(front, RANGES.get(kind) ?? []);

/** 前髪の上のふちの線の控え（前髪・立つ毛の並びごとに1回だけ測る）。はね毛は数えない（玉にかかれば、横へ回す） */
const lines = new Map<string, TopLine>();
export function lineOf(kind: number, cradle = 0): TopLine {
  const key = `${kind}|${cradle}`;
  let line = lines.get(key);
  if (!line) lines.set(key, (line = topLine(cradle ? cradled(cradle, '#000000', false) : front(kind, '#000000').filter((s) => s.k !== 'p' || s.d !== TUFTS[kind]?.d))));
  return line;
}
/** 置き場所の控え。同じ置き場所には同じ番号を付ける（前髪を替えても、玉が動かなければ同じ紙を使い回す） */
const spots: (readonly Seat[])[] = [];
const spotAt = new Map<string, number>();
const kept = new Map<string, number>();
/** うしろ髪 kind の玉を、前髪に合わせて置く場所の番号（seatOf が読む）。-1 = いつもの場所（頭の上に玉の無い髪型も） */
export function seatFront(kind: number, frontKind: number, cradle = 0): number {
  const balls = BALLS[kind];
  if (!balls) return -1;
  const key = `${kind}|${frontKind}|${cradle}`;
  let at = kept.get(key);
  if (at === undefined) {
    const seats = ready<'ball', readonly Seat[] | null>('ball', [kind, frontKind, cradle ? 1 : 0], () => seatsOf(balls, lineOf(frontKind, cradle)));
    const name = seats?.join('|') ?? '';
    at = !seats || seats.every(([dx, up, k]) => !dx && !up && k === 1) ? -1 : (spotAt.get(name) ?? spots.push(seats) - 1);
    if (at >= 0) spotAt.set(name, at);
    kept.set(key, at);
  }
  return at;
}
/** 置き場所の番号 → i 番目の玉のずれ */
export const seatOf = (at: number, i = 0): Seat => spots[at]?.[i] ?? SEAT_USUAL;
/** 頭の丸みのまん中（はね毛は、ここを中心に回す。根もとは髪の中のまま、先が玉の外に出る） */
const TUFT_AT: Pt = [50, 43];
/** 前髪の図形のうちはね毛（tuft の印の紙）だけを、頭の丸みに沿って玉の横へ回す（degrees = movesTuft の値）。ほかの図形はそのまま */
export function tuftBeside(front: Shape[], degrees: number): Shape[] {
  const a = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const turn = (_: string, px: string, py: string) => {
    const [x, y] = [Number(px) - TUFT_AT[0], Number(py) - TUFT_AT[1]];
    return `${r2(TUFT_AT[0] + x * cos - y * sin)} ${r2(TUFT_AT[1] + x * sin + y * cos)}`;
  };
  return front.map((s): Shape => (s.k === 'p' && s.tuft ? { ...s, d: s.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, turn) } : s));
}
/** ゆるおだんごの玉: 大きく平たい、少しふぞろいな丸。上・右・下・左のはしの点をだ円の 4 分の 1 ずつでつなぐ（どこも外へふくらむ。でこぼこにならない） */
const looseBall = ([tx, ty]: Pt, [rx, ry]: Pt, [bx, by]: Pt, [lx, ly]: Pt): string => {
  const q = 0.5523;
  const arc = (x: number, y: number, cx1: number, cy1: number, cx2: number, cy2: number) => `C${[cx1, cy1, cx2, cy2, x, y].map((v) => Math.round(v * 100) / 100).join(' ')}`;
  return `M${tx} ${ty}${arc(rx, ry, tx + (rx - tx) * q, ty, rx, ry + (ty - ry) * q)}${arc(bx, by, rx, ry + (by - ry) * q, bx + (rx - bx) * q, by)}${arc(lx, ly, bx + (lx - bx) * q, by, lx, ly + (by - ly) * q)}${arc(tx, ty, lx, ly + (ty - ly) * q, tx + (lx - tx) * q, ty)}Z`;
};

/** ゆるおだんご: 玉1枚 ＋ すじ2本。おだんごの1.5倍ほど横に広い */
const looseBun = (c: string, swirl: string, [dx, up, k]: Seat): Shape[] => {
  const at = (x: number, y: number): Pt => [50 + dx + (x - 50) * k, 6.7 - up + (y - 6.2) * k];
  const [mx, my] = at(50, 13.2);
  return [fill(looseBall(at(49.2, 6.2), at(62.3, 13.7), at(50.8, 20.3), at(37.6, 12.8)), c), ...curls(mx, my, 11.9 * k, 6.9 * k, swirl)];
};
/** おだんごの髪型: おだんご・おだんご2つ・低めのおだんご・ゆるおだんご */
export const BUNS: Styles = {
  // おだんご: きっちり結んだ小さな丸い玉。頭のうしろからのぞく（下は頭の紙にかくれる）
  15: ({ alt, topSwirl, front }) => ({ behind: topBun(alt, topSwirl, seatOf(front)), over: [] }),
  // おだんご2つ: 頭の左右の上にじかに付く玉。下のはしだけ頭のうしろへ入れる（深く入れるとくまの耳・離すと触角に見える）。ゴム・付け根の首は見せない
  16: ({ alt, topSwirl, front }) => {
    const at = PAIR.map((b, i): Pt => {
      const [dx, up] = seatOf(front, i);
      return [dx ? r2(b.x + dx) : b.x, r2(b.y - up)];
    });
    return { behind: PAIR.flatMap((b, i) => bun(at[i][0], at[i][1], b.rx, b.ry, alt, topSwirl, 35, i ? -1 : 1)), over: [] };
  },
  // 低めのおだんご: うなじでまとめた玉が、首の横からのぞく。玉の内がわはあごの紙のうしろ（あごの横のつまみに見えない）。ゴム・付け根の首は見せない（巻いた毛にかくれる）。服の手前（フードに切られて、かけらに見えない）
  17: ({ c, deep, swirl }) => ({
    behind: [soft(sym(NAPE), deep)],
    over: [],
    shoulder: bun(67.6, 71.7, 7.4, 6.3, c, swirl, 70),
  }),
  // ゆるおだんご: ゆるくまとめた玉。おだんごより大きく平たい、少しふぞろいな丸で見分ける（はみ出す毛先を足さない。角・ごみに見える）
  //   顔の横に細い後れ毛は下ろさない: 顔の紙のうしろの層なので、輪郭によって、耳・ほおとの間に小さな切れはしが残り、もみあげに見える
  34: ({ alt, topSwirl, front }) => ({ behind: looseBun(alt, topSwirl, seatOf(front)), over: [] }),
};
