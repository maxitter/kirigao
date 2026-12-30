/**
 * 役割: 無精ひげ（全体・こいめ）の形。うすい土台と短い毛を、顔の紙の中だけに置く（口のまわりの無精ひげ mouthBeard も、stubble() を使う）。
 * 入出力: stubbleBeard(paper, こいめか) → { jaw } / stubble(paper, 色の割合, 毛の間かく, 外の土台, 中の土台, 細い面か) → 土台2枚と毛のパス
 */
import { jawLine } from '../base.ts';
import { fill, mix, pathPoints, type Shape } from '../geom.ts';
import { shortHair } from './beardColor.ts';
import { within, type Dot2 } from './beardGeom.ts';
import type { Paper } from './beardPaper.ts';
import { BURN_TOP } from './beardTable.ts';
import type { Beard } from './beardGeom.ts';
import { r1 } from './round.ts';

/** 無精ひげの色（肌に、髪の色を混ぜる割合。不透明）: [ふちのうすい土台, 中の土台, 短い毛]。うすい / こいめ */
export const STUBBLE = [0.07, 0.14, 0.5] as const;
const STUBBLE_DARK = [0.16, 0.27, 0.8] as const;
/** 短い毛1本が土台の面に全部収まるか・口をよける穴にかからないかを見る点（毛の根もとから。長さ 0.45・太さの半分 0.2 に、少し余りを足す） */
const HAIR_BOX = [-0.3, 0, 0.3].flatMap((dx) => [-0.3, 0.22, 0.75].map((dy) => [dx, dy] as const));
/** 短い毛の並び（右半分）: [まん中からのはば, 高さ, まん中の毛なら 1]。間かくごとに1回だけ作る */
type HairSpot = readonly [x: number, y: number, mid: boolean];
const hairGrids = new Map<number, readonly HairSpot[]>();
/** 毛の並びの下のはし（いちばん低いあごより下）・毛どうしの間（間かくに対する割合。たては毛の長さの分0.85倍にちぢめて測る）・まん中の毛を左右へずらす量・ならす回数 */
const HAIR_FOOT = 90;
const HAIR_APART = 0.9;
const HAIR_FLAT = 0.85;
const HAIR_MID = 0.2;
const HAIR_EVEN = 24;
/**
 * 短い毛の並び: 間がほぼ同じで、少しずつずれる。たがいちがいの列を決まった量だけゆらし、近すぎる毛どうしを少しずつはなしてならす（近い毛を消すと、あとが毛の無いすじに見える）。
 *   左右は同じ並び。まん中の毛だけは、右か左へずらして1本ずつ置く（まん中の線の上に並べると、たて1列のもように見える）ので、どちらへずらしてもとなりとはなれるようにならす
 */
function hairGrid(step: number): readonly HairSpot[] {
  const kept = hairGrids.get(step);
  if (kept) return kept;
  /** 決まった並びのゆらぎ（−0.5〜0.5。いつも同じ） */
  const noise = (i: number, k: number) => {
    const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  const rows: { x: number; y: number; mid: boolean }[][] = [];
  let i = 0;
  for (let y = BURN_TOP; y < HAIR_FOOT; y += step * 0.8) {
    const odd = rows.length % 2;
    const row: (typeof rows)[number] = [];
    for (let x = odd * step * 0.5; x < 26; x += step) {
      i++;
      const mid = x === 0;
      row.push({ x: mid ? step * HAIR_MID : x + noise(i, 1) * step * 0.8, y: y + noise(i, 2) * step * 0.7, mid });
    }
    rows.push(row);
  }
  const want = step * HAIR_APART;
  /** a と、b（side = -1 なら左右を返した b）を、近すぎる分だけはなす */
  const part = (a: (typeof rows)[number][number], b: (typeof rows)[number][number], side: 1 | -1) => {
    const [dx, dy] = [b.x * side - a.x, (b.y - a.y) * HAIR_FLAT];
    const far = Math.hypot(dx, dy) || 0.01;
    if (far >= want) return;
    const k = ((want - far) / far) * 0.25;
    // まん中の毛は横へ動かさない
    if (!a.mid) a.x -= dx * k;
    if (!b.mid) b.x += dx * k * side;
    a.y -= (dy * k) / HAIR_FLAT;
    b.y += (dy * k) / HAIR_FLAT;
  };
  for (let n = 0; n < HAIR_EVEN; n++) {
    rows.forEach((row, r) => {
      row.forEach((a, c) => {
        for (const other of [row.slice(c + 1), rows[r + 1] ?? [], rows[r + 2] ?? []]) for (const b of other) if (Math.abs(b.x - a.x) < want * 2) part(a, b, 1);
        // 左右を返した相手（まん中の近くだけ）
        if (a.x < want) for (const other of [row, rows[r + 1] ?? [], rows[r + 2] ?? []]) for (const b of other) if (b.x < want && !(a.mid && b.mid)) {
          if (a === b) a.x = Math.max(a.x, want / 2);
          else part(a, b, -1);
        }
      });
    });
  }
  const made = rows.flat().map(({ x, y, mid }): HairSpot => [x, y, mid]);
  hairGrids.set(step, made);
  return made;
}
/** 細い面（鼻の下の面・大きく開いた口の下のあごの面）の毛: 横の間・同じ列のたての間・となりの列との高さの差・高さのゆらぎ・上のふちから下げる量・横のゆらぎ / 面のたてのあきが THIN より低ければ細い面と見る */
const THIN = 2;
const THIN_STEP = 1.3;
const THIN_ROW = 1.55;
const THIN_ZIG = 0.72;
const THIN_WAVE = 0.15;
const THIN_TOP = 0.15;
const THIN_SWAY = 0.28;
  // ---- 無精ひげ: うすい土台（肌と髪を混ぜた不透明の色）＋ 短い毛（1つのパス）。毛は、土台の面の中に全部収まる物だけ（面の外に1本ずつ浮くと、鼻毛・ごみに見える）。ふちは土台のうすい色（rim）でぼかす
  //   own = 細い面の毛を、面の上のふちに沿わせて置く（口のまわりの無精ひげ）
export function stubble(f: Paper, [rim, ground, hairs]: readonly [number, number, number], step: number, base: string, core: string, own = false): Shape[] {
  const { hole, shape, hair, skin, c } = f;
  const rings = pathPoints(base, 8);
  const gaps = pathPoints(hole(), 4);
  /** 顔の紙の右半分（まん中からのはば・高さ）。毛1本の全体がこの中にある物だけ描く（あごの線で切れた毛の残りが、ふちに点になって並ぶ） */
  const face: [number, number][] = [[0, BURN_TOP], [24.98, BURN_TOP], ...jawLine(shape).map(([x, y]): [number, number] => [x - 50, y])];
  /** 毛1本が、土台の面の中に全部収まり、口をよける穴にかからない */
  const fits = (x: number, y: number) => HAIR_BOX.every(([dx, dy]) => rings.some((poly) => within(poly, x + dx, y + dy)) && !gaps.some((gap) => within(gap, x + dx, y + dy)));
  const tone = shortHair(hair, skin);
  let d = '';
  /** 面のうち、並び（hairGrid）を使わずに、上のふちに沿って毛を置く細い面 */
  const bands: Dot2[][] = [];
  /** 毛1本（根もと (50 + x, y)。先は外へ少しひらく） */
  const put = (x: number, y: number) => {
    d += `M${r1(50 + x)} ${r1(y)}l${Math.sign(x) * 0.1} 0.45`;
  };
  if (own) for (const ring of rings) {
    const [, x1, y0, y1] = [0, 1].flatMap((n) => [Math.min(...ring.map((p) => p[n])), Math.max(...ring.map((p) => p[n]))]);
    /** 中心から x の所で、毛が収まる高さ（0.1 おき） */
    const room = (x: number) => Array.from({ length: Math.ceil((y1 - y0) * 10) }, (_, i) => r1(y0 + i / 10)).filter((y) => y0 <= y && y <= y1 && HAIR_BOX.every(([dx, dy]) => within(face, Math.abs(x + dx), y + dy)) && fits(50 + x, y) && within(ring, 50 + x, y));
    if (room(0.6).length / 10 > THIN && y1 > c) continue;
    bands.push(ring);
    // 細い面に高さのそろった並びを重ねると、横1列だけ残ってぬい目に見える。面の上のふちから測って、1本おきに上下へずらす
    for (let k = 0; THIN_STEP * (k + 0.5) < x1 - 50; k++) {
      const wave = (n: number) => Math.sin(k * 7.3 + n * 4.1 + 1.1);
      const at = THIN_STEP * (k + 0.5);
      for (const side of [1, -1]) {
        const free = room(side * at);
        if (!free.length) continue;
        const [from, to] = [free[0], free[free.length - 1]];
        const start = Math.min(to, from + THIN_TOP + (k % 2 ? THIN_ZIG : 0) + wave(0) * THIN_WAVE);
        for (let n = 0; start + n * THIN_ROW <= to + 0.01; n++) {
          // 横にも1本ずつゆらす（たての列にそろえない。まん中の1組は外へだけ。近づくと「ハ」の字の鼻毛に見える）。ゆらすと面から出る所は、ゆらさない
          const y = r1(Math.max(from, start + n * THIN_ROW));
          const x = [side * r1(at + (k ? wave(n + 1) : Math.abs(wave(n + 1))) * THIN_SWAY), side * r1(at)].find((v) => fits(50 + v, y) && HAIR_BOX.every(([dx, dy]) => within(face, Math.abs(v + dx), y + dy)));
          if (x !== undefined) put(x, y);
        }
      }
    }
  }
  /** 右・左のどちらへも置けるまん中の毛 */
  const mids: Dot2[] = [];
  for (const [x0, y0, mid] of hairGrid(step)) {
    // 描く値（小数 1桁）で確かめる
    const [x, y] = [r1(x0), r1(y0)];
    if (bands.some((ring) => within(ring, 50 + x, y))) continue;
    // 顔の紙で切り抜かれる毛は置かない（1本の全体が顔の中）
    if (!HAIR_BOX.every(([dx, dy]) => within(face, Math.abs(x + dx), y + dy))) continue;
    const sides = [1, -1].filter((side) => fits(50 + side * x, y));
    if (mid && sides.length === 2) mids.push([x, y]);
    else if (!mid) for (const side of sides) put(side * x, y);
  }
  // まん中の毛は、上から1本おきに右・左へ（左右で同じ数。余った1本はまん中に置く）
  mids.forEach(([x, y], n) => put(n === mids.length - 1 && n % 2 === 0 ? 0 : n % 2 ? -x : x, y));
  return [{ ...fill(base, mix(skin, tone, rim)), lift: 0 }, { ...fill(core, mix(skin, tone, ground)), lift: 0 }, { k: 'p', d, s: mix(skin, tone, hairs), w: 0.4, lift: 0 }];
}

/** 無精ひげ（1 = うすい・11 = こいめ） */
export function stubbleBeard(f: Paper, dark: boolean): Pick<Beard, 'jaw'> {
  const { jawPaper, cheekLine, hole } = f;
  return dark
    ? { jaw: stubble(f, STUBBLE_DARK, 1.5, jawPaper(cheekLine(0.5), hole()), jawPaper(cheekLine(1.8), hole())) }
    : { jaw: stubble(f, STUBBLE, 1.8, jawPaper(cheekLine(0.6), hole()), jawPaper(cheekLine(2), hole())) };
}
