/**
 * 役割: かぶり物の下・横に 見えている髪が「髪と 読めるか」を、塗り分けた画素で 測る（開発用。配る物には入れない。絵は、寸法と札から pattern/worn.ts が決めたおさめ方だけを読む）。
 *   決まり A（browFault）: 前髪の上を かくす かぶり物（COVERS）の下の前髪は、「しまう」か「見せる」の どちらかだけ。
 *     しまう: おでこ（x = 50 ± BROW_HALF・かぶり物の下のふちより下・目より上）に、前髪の層が DUST□ 以上 見えない
 *     見せる: ①面積の SHARE 以上が 1 つながり ②かぶり物の下のふちに 続けて接する長さが TOUCH 以上 ③接している所の 高さの平均が TALL 以上 ④まん中を おおう前髪（ACROSS）は、まん中（x = 50 ± MID_HALF）でも 高さの平均が MID 以上 ⑤左右対称の前髪は、片方だけに見える はばが LOP 以下
 *   決まり B（sideFault）: 前髪を しまった組の、かぶり物の下に見える髪は、手本の前髪（SAMPLE。刈った髪＝坊主・ふつう＝みじかい・巻いた髪＝くるくる）を しまった絵と 同じ（ちがいは SAME□ 未満）
 *   決まり C（trimFaults）: はちまき・王冠・ヘアバンド・ヘッドホンの ふちに、とげ・細い線・小さな肌・片がわだけの三日月を 残さない
 *     王冠・ヘアバンドの下: 前髪の 高さが ちがう所（横の髪に つながらない こぶ・歯・線）は、いちばん高い所で TALL 以上。まん中だけ 太く たれる こぶを 作らない
 *     王冠・ヘッドホンの外（上）: 髪の かたまりは 厚さ（中に入る 丸の半径）THICK 以上。片がわだけなら 厚さ ÷ 長さ も CRESCENT 以上
 *     王冠の上: ひと続きの 山（高さ HILL_MIN 以上）か、無し（薄い 三日月・両はしの こぶ・柱の横の かたまりを 残さない）
 *     はちまきの上: 髪に囲まれた 肌は SKIN□ 以上（分け目・生えぎわと 読める 大きさ）か、無し ／ ヘッドホンの パッドの下に、はなれた 前髪の 先・ほおへ 出る 毛束の先が 出ない
 *   決まり D（loneLocks）: ふちから、額の毛の 先だけが 1〜2 本 ぶら下がらない ／ E（flowNotch）: 流した前髪の 流れの 始まりに 短い とげが 無い ／ F（crownCorner）: 王冠の 横の 髪の 外の線に 角が 無い
 *        G（hemLine）: 王冠・ヘアバンドの 下の 髪は、まん中で 面に 見える 厚さか、無し ／ H（browLop）: はちまきの 上の おでこの肌は 左右 同じ形か、無し
 * 入出力: browOf(art) → Brow（測った数） / browFault(front, brow) → 破りの説明 | null（しまえている・見せている なら null）
 *         sideFault(art, sample) → 破りの説明 | null / trimFaults(art, hat) → 破りの説明の配列
 *         loneLocks(art) → 破りの説明の配列 / flowNotch・crownCorner・browLop(art) → 測った数（上限は FLOW_BACK・CORNER_MAX・BROW_LOP） / hemLine(art) → 線の 厚さ | null / crownHills(art) → 王冠の上の 髪の 山の 高さ
 */
import { paint, type Painted } from './auditPaint.ts';
import type { FaceArt } from '../core/draw.ts';
import { FRONT_NAMES, front as frontOf, hasTop } from '../core/hairFront.ts';
import { HAT_NAMES, hat as hatOf } from '../core/hats.ts';
import { endOf } from '../core/pattern/side.ts';
import { HAT_SITS, WORN_FRONTS } from '../core/pattern/wornData.ts';
import { edgeLine } from '../core/pattern/wornLine.ts';

/** 前髪の上を かくす かぶり物（深くかぶる帽子・はちまき。札 HAT_SITS で決まる） */
export const COVERS: readonly number[] = HAT_SITS.flatMap((sit, kind) => (sit === 'deep' || sit === 'band' ? [kind] : []));
/** 決まり C で 見る 形が それぞれ ちがう かぶり物（名前で 引く） */
export const [BAND, CROWN, HAIRBAND, PHONES] = (['はちまき', '王冠', 'ヘアバンド', 'ヘッドホン'] as const).map((name) => HAT_NAMES.indexOf(name));
const frontsOf = (ok: (kind: number) => boolean): readonly number[] => FRONT_NAMES.flatMap((_, kind) => (ok(kind) ? [kind] : []));
/** 左右の 差を 見る所（髪の座標。おでこの 右半分）と、左右対称と みなす 差 */
const HALF_XS = Array.from({ length: 40 }, (_, i) => 50.25 + i * 0.5);
const EVEN = 1;
/** 片がわへ 流す・左右で ちがう前髪（ほかは 左右対称）: 土台の 下のふちが、左右で EVEN より ちがう。とかし上げる髪は、下のふちが 生えぎわなので、流れの 出る 上の輪郭で 見る */
export const SWEPT: readonly number[] = frontsOf((kind) => {
  const base = frontOf(kind, '#000000').slice(0, 1);
  const side = endOf(kind).end === 'comb' ? 'top' : 'low';
  const [right, left] = [HALF_XS, HALF_XS.map((x) => 100 - x)].map((xs) => edgeLine(base, xs, side));
  return base.length > 0 && right.some((y, i) => Math.abs(y - left[i]) > EVEN);
});
/** おでこの まん中まで おおう前髪: まん中が 高くなる形（札 open・own）と、髪の紙が 無い物の ほか */
export const ACROSS: readonly number[] = frontsOf((kind) => hasTop(kind) && !WORN_FRONTS[kind].open && WORN_FRONTS[kind].worn !== 'own');

export const DUST = 0.25;
export const BROW_HALF = 20;
/** この はばの中へ 入らない かたまりは、もみあげの 内のふち（前髪に 数えない。決まり B が 見る） */
export const SIDE_HALF = 18;
export const SHARE = 0.9;
export const TOUCH = 12.5;
export const TALL = 5;
export const MID = 3.5;
export const MID_HALF = 8;
export const LOP = 8;
export const THICK = 0.85;
export const CRESCENT = 0.07;
export const SKIN = 28;
/** まん中の こぶ: 両わきの 高さの限り・こぶの はば（これ以上）・こぶの高さ（これより低い。長い前髪は 当たらない） */
export const [NECK, LUMP_WIDE, LUMP_TALL] = [2, 8, 8];
/** ヘッドホンの パッドの まん中より 下の高さ（ふつうの もみあげの先は これより 上） */
export const PAD_LOW = 54;
/** 目の高さ（これより下は 前髪として 見ない）・おでこの 上の限り */
const EYE_Y = 56;
const RES = 4;

export interface Brow { area: number; share: number; touch: number; tall: number; mid: number; lop: number }

const isFront = (key: string | undefined) => key !== undefined && key.startsWith('hairF');
const isHair = (key: string | undefined) => key !== undefined && key.startsWith('hair');
const mean = (list: readonly number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const keyAt = (p: Painted, i: number): string | undefined => (p.top[i] < 0 ? undefined : p.keys[p.top[i]]);

/** want の画素の つながり（4 方向）ごとの、画素の番号の列 */
function lumps(size: number, want: (i: number) => boolean): number[][] {
  const seen = new Uint8Array(size * size);
  const out: number[][] = [];
  for (let s = 0; s < size * size; s++) {
    if (seen[s] || !want(s)) continue;
    const [list, stack] = [[] as number[], [s]];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      list.push(i);
      const x = i % size;
      for (const j of [x ? i - 1 : -1, x < size - 1 ? i + 1 : -1, i - size, i + size]) {
        if (j < 0 || j >= size * size || seen[j] || !want(j)) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    out.push(list);
  }
  return out;
}

/** 列（x）ごとの、かぶり物の いちばん下の画素（目より上。無ければ -1）。x は おでこの左はしから */
function rimOf(p: Painted): { from: number; rim: number[] } {
  const hat = p.keys.indexOf('hat');
  const from = (50 - BROW_HALF) * p.res;
  const rim = Array.from({ length: BROW_HALF * 2 * p.res }, (_, i) => {
    let y = EYE_Y * p.res;
    while (y >= 0 && p.top[y * p.size + from + i] !== hat) y--;
    return y;
  });
  return { from, rim };
}

export function browOf(art: FaceArt, res = RES): Brow {
  const p = paint(art, res);
  const N = p.size;
  const { from, rim } = rimOf(p);
  const seen = (i: number) => {
    const [x, y] = [(i % N) - from, Math.floor(i / N)];
    return x >= 0 && x < rim.length && y > rim[x] && y < EYE_Y * res && isFront(keyAt(p, i));
  };
  const parts = lumps(N, seen).filter((l) => l.length / (res * res) >= DUST && l.some((i) => Math.abs((i % N) + 0.5 - N / 2) < SIDE_HALF * res)).sort((a, b) => b.length - a.length);
  const area = parts.reduce((n, l) => n + l.length, 0) / (res * res);
  const main = new Set(parts[0] ?? []);
  const tallAt = rim.map((y, i) => {
    let n = 0;
    while (main.has((y + 1 + n) * N + from + i)) n++;
    return n / res;
  });
  let [best, start] = [0, 0];
  for (let i = 0; i < tallAt.length; i++) {
    let n = 0;
    while (tallAt[i + n] > 0) n++;
    if (n > best) [best, start] = [n, i];
    i += n;
  }
  const at = tallAt.map((h) => h > 0.5);
  const half = MID_HALF * res;
  return {
    area,
    share: area ? parts[0].length / (res * res) / area : 1,
    touch: best / res,
    tall: mean(tallAt.slice(start, start + best)),
    mid: mean(tallAt.slice(tallAt.length / 2 - half, tallAt.length / 2 + half)),
    lop: at.filter((v, i) => v && !at[at.length - 1 - i]).length / res,
  };
}

export function browFault(front: number, b: Brow): string | null {
  if (b.area < DUST) return null;
  const why = [
    b.share < SHARE && `はなれた 切れはし（いちばん大きい かたまりが ${Math.round(b.share * 100)}%）`,
    b.touch < TOUCH && `ふちに 付く長さ ${b.touch.toFixed(1)}`,
    b.tall < TALL && `高さ ${b.tall.toFixed(1)}`,
    ACROSS.includes(front) && b.mid < MID && `まん中の高さ ${b.mid.toFixed(1)}`,
    !SWEPT.includes(front) && b.lop > LOP && `片方だけの はば ${b.lop.toFixed(1)}`,
  ].filter(Boolean);
  return why.length ? why.join('・') : null;
}

/** 手本と ちがう所が これより少なければ 同じ絵（もみあげの ふちの線 1 本ぶん） */
export const SAME = 1;
/** 決まり B の 手本の前髪の番号 */
const sample = (name: (typeof FRONT_NAMES)[number]) => FRONT_NAMES.indexOf(name);
export const SAMPLE = { crop: sample('坊主'), lock: sample('みじかい'), curl: sample('くるくる') };
export function sideFault(art: FaceArt, sample: FaceArt, res = RES): string | null {
  const [a, b] = [paint(art, res), paint(sample, res)];
  const N = a.size;
  // 列ごとに、かぶり物の いちばん下より 下だけを くらべる（はちまきの上の髪は 前髪ごとに ちがってよい）
  //   帯の 長さ・高さは 前髪ごとに ちがう（髪の はばに 合わせる）ので、どちらかの絵で かぶり物が ある所より 下だけを 数える（帯の はしの 長さの ちがいを、髪の ちがいに 数えない）
  const hats = [a.keys.indexOf('hat'), b.keys.indexOf('hat')];
  const low = Array.from({ length: N }, (_, x) => {
    let y = N - 1;
    while (y >= 0 && a.top[y * N + x] !== hats[0] && b.top[y * N + x] !== hats[1]) y--;
    return y;
  });
  const side = low.findIndex((y) => y >= 0);
  const last = N - 1 - [...low].reverse().findIndex((y) => y >= 0);
  let n = 0;
  for (let i = 0; i < N * N; i++) {
    const x = i % N;
    const floor = x < side ? low[side] : x > last ? low[last] : low[x];
    if (Math.floor(i / N) > floor && isHair(keyAt(a, i)) !== isHair(keyAt(b, i))) n++;
  }
  const area = n / (res * res);
  return area >= SAME ? `手本の もみあげと ちがう ${area.toFixed(1)}□` : null;
}

/** かたまりの 厚さ（中に入る いちばん大きい 丸の半径。画素を 外から 1 つずつ けずって 数える） */
function thickness(list: readonly number[], N: number, res: number): number {
  let cur = new Set(list);
  let n = 0;
  while (cur.size) {
    cur = new Set([...cur].filter((i) => cur.has(i - 1) && cur.has(i + 1) && cur.has(i - N) && cur.has(i + N)));
    n++;
  }
  return n / res;
}
const spot = (list: readonly number[], N: number, res: number) => `(${(mean(list.map((i) => i % N)) / res).toFixed(0)}, ${(mean(list.map((i) => Math.floor(i / N))) / res).toFixed(0)})`;

/** 王冠の 上に 見える髪の 山の 高さの 下限（形のテスト かざり③ と 同じ） */
export const HILL_MIN = 3;
/** 王冠の 上のはし（先の玉は のぞく）より 上に見える 髪の かたまりの 高さ。左から 順に とは かぎらない */
export function crownHills(art: FaceArt, res = 8): number[] {
  const bead = hatOf(CROWN, '#888888').front[3];
  const same = (s: object) => 'd' in s && 'd' in bead && s.d === bead.d;
  const p = paint({ ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: g.shapes.filter((s) => !same(s)) } : g)) }, res);
  const N = p.size;
  const hat = p.keys.indexOf('hat');
  const top = Array.from({ length: N }, (_, x) => { for (let y = 0; y < N; y++) if (p.top[y * N + x] === hat) return y; return -1; });
  return lumps(N, (i) => isHair(keyAt(p, i)) && top[i % N] > Math.floor(i / N)).filter((l) => l.length > 0.1 * res * res).map((l) => {
    const ys = l.map((i) => Math.floor(i / N));
    return (ys.reduce((a, b) => Math.max(a, b)) - ys.reduce((a, b) => Math.min(a, b)) + 1) / res;
  });
}

export function trimFaults(art: FaceArt, hat: number, res = 8): string[] {
  const p = paint(art, res);
  const N = p.size;
  const found: string[] = [];
  const size = (l: readonly number[]) => l.length / (res * res);
  const hatId = p.keys.indexOf('hat');
  if (hat === CROWN || hat === HAIRBAND) {
    const { from, rim } = rimOf(p);
    const h = rim.map((y, i) => {
      let n = 0;
      while (isFront(keyAt(p, (y + 1 + n) * N + from + i))) n++;
      return n / res;
    });
    // 高さ 0.5 より 低い所で 分けた、ひと続きの 髪。おでこの はし（横の髪）に つながる物は 見ない
    for (let i = 0; i < h.length; i++) {
      let n = 0;
      while (h[i + n] >= 0.5) n++;
      if (n / res >= 0.5 && i > 0 && i + n < h.length && Math.max(...h.slice(i, i + n)) < TALL) found.push(`帯の下の 切れはし 高さ ${Math.max(...h.slice(i, i + n)).toFixed(1)} はば ${(n / res).toFixed(1)}`);
      i += n;
    }
    // まん中だけ 太く たれる こぶ（両わきが NECK より 低く、たれる所の はばが LUMP_WIDE 以上。毛先の歯は はばが せまいので 当たらない）
    const [low, half] = [h.map((v) => v < NECK), h.length / 2];
    const [left, right] = [low.lastIndexOf(true, half), low.indexOf(true, half)];
    const bump = left >= 0 && right >= 0 ? h.slice(left + 1, right) : [];
    const peak = bump.reduce((a, b) => Math.max(a, b), 0);
    if (bump.length / res >= LUMP_WIDE && peak < LUMP_TALL && left > 4 * res && right < h.length - 4 * res) found.push(`まん中の こぶ 高さ ${peak.toFixed(1)} はば ${(bump.length / res).toFixed(1)}`);
    // はしから はしまで続く 細い線
    const inner = h.slice(6 * res, -6 * res);
    if (Math.min(...inner) > 0 && Math.max(...inner) < 2.5) found.push(`帯の下の 細い線 高さ ${Math.max(...inner).toFixed(1)}`);
  }
  if (hat === BAND) {
    const skin = p.keys.indexOf('head');
    for (const l of lumps(N, (i) => p.top[i] === skin && Math.floor(i / N) < 40 * res)) {
      if (l.some((i) => Math.floor(i / N) < 33 * res) && size(l) >= DUST && size(l) < SKIN) found.push(`帯の上の 小さな肌 ${size(l).toFixed(1)}□ ${spot(l, N, res)}`);
    }
  }
  if (hat === CROWN || hat === PHONES) {
    const top = Array.from({ length: N }, (_, x) => {
      for (let y = 0; y < N; y++) if (p.top[y * N + x] === hatId) return y;
      return -1;
    });
    const out = lumps(N, (i) => isHair(keyAt(p, i)) && top[i % N] > Math.floor(i / N)).filter((l) => size(l) >= DUST);
    const sides = new Set(out.map((l) => mean(l.map((i) => i % N)) > N / 2));
    for (const l of out) {
      const t = thickness(l, N, res);
      const xs = l.map((i) => i % N);
      const ys = l.map((i) => Math.floor(i / N));
      const long = Math.hypot(xs.reduce((a, b) => Math.max(a, b)) - xs.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b)) - ys.reduce((a, b) => Math.min(a, b))) / res;
      if (t < THICK) found.push(`外の髪の 細い すじ 厚さ ${t.toFixed(2)} ${spot(l, N, res)}`);
      else if (hat === PHONES && sides.size === 1 && t / long < CRESCENT) found.push(`片がわだけの 三日月 ${(t / long).toFixed(3)} ${spot(l, N, res)}`);
    }
  }
  if (hat === CROWN) {
    const hills = crownHills(art, res);
    if (hills.length > 1 || (hills.length && hills[0] < HILL_MIN)) found.push(`王冠の上の髪が ひと続きの 山でない（高さ ${hills.map((v) => v.toFixed(1)).join('・')}）`);
  }
  if (hat === PHONES) {
    // うしろ髪に つながる髪は、パッドの下へ おりる 長い髪の つづきなので 見ない（パッドが ほおに ふれると、上の髪とは 切れる）
    for (const l of lumps(N, (i) => isHair(keyAt(p, i)))) {
      if (size(l) >= DUST && l.every((i) => Math.floor(i / N) > 44 * res && isFront(keyAt(p, i)))) found.push(`パッドの下の つめ ${size(l).toFixed(1)}□ ${spot(l, N, res)}`);
    }
    // パッドの内がわを 通って、パッドの下の ほおへ 出る 毛束の先（横をおろした うしろ髪に つながる髪は、外がわに 髪が続くので 当たらない）
    for (const turn of [false, true]) {
      const at = (x: number, y: number) => y * N + (turn ? N - 1 - x : x);
      for (let y = N - 1, done = false; y > PAD_LOW * res && !done; y--) for (let x = 0; x < N / 2; x++) {
        if (!isFront(keyAt(p, at(x, y)))) continue;
        done = true;
        let out = x;
        while (out >= 0 && isFront(keyAt(p, at(out, y)))) out--;
        if (!isHair(keyAt(p, at(Math.max(0, out - 1), y)))) found.push(`ほおへ 出る つめ 高さ ${(y / res).toFixed(1)}（${turn ? '右' : '左'}）`);
        break;
      }
    }
  }
  return found;
}

// ---- 決まり D〜H（8 回目の 直し。形のテスト 帽×髪⑩〜⑯） ----
/** ふちの下に 見える 前髪の 高さ（列ごと。x は おでこの左はしから） */
function tallsOf(art: FaceArt, res: number): number[] {
  const p = paint(art, res);
  const { from, rim } = rimOf(p);
  return rim.map((y, i) => {
    let n = 0;
    while (isFront(keyAt(p, (y + 1 + n) * p.size + from + i))) n++;
    return n / res;
  });
}
/** ぶら下がる毛: 両わきが 肌の かたまりが LONE_MOST 本まで・はば LONE_WIDE 未満・高さ LONE_TALL 以上（間を あけて 何本も 下りる 前髪 ＝ シースルー は 当たらない） */
export const [LONE_MOST, LONE_WIDE, LONE_TALL] = [2, 7, 1.5];
/** 決まり D: かぶり物の ふちから、額の毛の 先だけが 1〜2 本 ぶら下がらない（根もとの 生えぎわが かくれると、黒い つめ・かざりの 切れはしに 見える） */
export function loneLocks(art: FaceArt, res = RES): string[] {
  const h = tallsOf(art, res);
  const isles: string[] = [];
  for (let i = 0; i < h.length; i++) {
    let n = 0;
    while (h[i + n] > 0) n++;
    const tall = Math.max(0, ...h.slice(i, i + n));
    if (n && i > 0 && i + n < h.length && n / res < LONE_WIDE && tall >= LONE_TALL) isles.push(`ぶら下がる毛 はば ${(n / res).toFixed(1)} 高さ ${tall.toFixed(1)}`);
    i += n;
  }
  return isles.length <= LONE_MOST ? isles : [];
}
/** 流れの 始まり から この はばの 中を 見る・下のふちが もどる 高さの 上限 */
export const [FLOW_FROM, FLOW_BACK] = [9, 0.35];
/** 決まり E: 流した前髪の 流れの 始まり（ふちから 出てくる所）の 下のふちは、なめらかに 下がる一方（短い毛先が 1 本 つき出て とげに 見えない）。戻り値: 下のふちが いちばん もどる 高さ（始まりが 見えない・はしから 続く 前髪は 0）。turn = 左へ 流す前髪 */
export function flowNotch(art: FaceArt, turn = false, res = 8): number {
  const p = paint(art, res);
  const { rim } = rimOf(p);
  const talls = tallsOf(art, res);
  const [h, y] = turn ? [[...talls].reverse(), [...rim].reverse()] : [talls, rim];
  // もみあげに つながる はしの 髪を 通りすぎた、肌の 次の 始まり
  const skin = h.findIndex((v) => v === 0);
  const start = h.findIndex((v, i) => i > skin && v > 0);
  if (skin < 0 || start < 0) return 0;
  let [low, back] = [0, 0];
  for (let i = start; i < Math.min(h.length, start + FLOW_FROM * res) && h[i] > 0; i++) {
    const at = (y[i] + 1) / res + h[i];
    low = Math.max(low, at);
    back = Math.max(back, low - at);
  }
  return back;
}
/** 角を 測る 線分の 長さ（高さ）・王冠の 横の 髪の 外の線の 折れの 上限（度） */
export const [CORNER_STEP, CORNER_MAX] = [2.5, 12.5];
/** 決まり F: 王冠の 下のふちから 目の高さまで、髪の 外の線は 1 本の 丸い線（耳の上で 折れて 角に ならない）。戻り値: いちばん 折れる 角度（度。左右の 大きいほう。外へ とがる 向きだけ） */
export function crownCorner(art: FaceArt, res = 8): number {
  const p = paint(art, res);
  const N = p.size;
  const hat = p.keys.indexOf('hat');
  let rows = 0;
  for (let i = 0; i < N * N; i++) if (p.top[i] === hat) rows = Math.floor(i / N);
  let worst = 0;
  for (const right of [false, true]) {
    const edge: number[] = [];
    // 王冠の 下のふちは 弧（はしが 高い）なので、いちばん下から 4 上から
    for (let y = rows - 4 * res; y < 46 * res; y++) {
      let x = 0;
      while (x < N / 2 && !isHair(keyAt(p, y * N + (right ? N - 1 - x : x)))) x++;
      edge.push(-x / res);
    }
    const k = CORNER_STEP * res;
    for (let i = k; i + k < edge.length; i++) {
      const [a, b] = [Math.atan2(edge[i] - edge[i - k], CORNER_STEP), Math.atan2(edge[i + k] - edge[i], CORNER_STEP)];
      worst = Math.max(worst, ((a - b) * 180) / Math.PI);
    }
  }
  return worst;
}
/** 生えぎわの 髪が「面」に 見える 厚さ（まん中 50 ± MID_HALF の 平均） */
export const SHEET_MIN = 2.1;
/** 決まり G: 王冠・ヘアバンドの 下のふちと 額の 間の 髪は、面（厚さの平均 SHEET_MIN 以上）か、まん中で かくれる（0）。細い線だけが 続くと、かぶり物の ふち取りに 見える。戻り値: 線に なっている 厚さ | null */
export function hemLine(art: FaceArt, res = 8): number | null {
  const h = tallsOf(art, res);
  const mid = h.slice(h.length / 2 - MID_HALF * res, h.length / 2 + MID_HALF * res);
  return Math.min(...mid) > 0 && mean(mid) < SHEET_MIN ? mean(mid) : null;
}
/** 帯の上の 肌の、左右の 面積の 差 ÷ 合計 の 上限 */
export const BROW_LOP = 0.08;
/** 決まり H: はちまきの 上に 見える おでこの肌は、左右 同じ形か、無し（片がわへ とがった くさびだと、小さい表示で 帯の上が かたむいて ふくらんで 見える）。戻り値: 左右の 差 ÷ 合計（肌が 無ければ 0） */
export function browLop(art: FaceArt, res = RES): number {
  const p = paint(art, res);
  const { from, rim } = rimOf(p);
  const hat = p.keys.indexOf('hat');
  const sum = [0, 0];
  rim.forEach((_, i) => {
    let y = 0;
    while (y < p.size && p.top[y * p.size + from + i] !== hat) if (keyAt(p, y++ * p.size + from + i) === 'head') sum[i < rim.length / 2 ? 0 : 1]++;
  });
  const all = sum[0] + sum[1];
  return all / (res * res) < DUST ? 0 : Math.abs(sum[0] - sum[1]) / all;
}
