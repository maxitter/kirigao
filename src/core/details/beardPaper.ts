/**
 * 役割: ひげの紙の部品（毛束の紙・あごの下へ出る紙・あごの紙・口を囲む輪・ほおの線と毛束）。種類ごとのひげが組み合わせて使う。
 * 入出力: paperOf(ctx) → Paper（ctx に、次の部品を足した物）
 *   edgePaper: nape（首にかかる分）・flows（毛束の紙）・brim（ほおから続くあごの下の紙）・tuft（あごの線から下のふち）
 *   jawSheets: jawPaper（外のふちの点を紙にする）・sheets（あごの紙）・lipRim（口を囲む輪）/ cheekParts: cheekLine（もみあげ〜ほおの線）・cheekLocks（ほおの毛束）
 */
import { HEAD_SY, hy, jawY } from '../base.ts';
import { fill, type Shape } from '../geom.ts';
import { smooth, locks, tuck, twin, type Dot, type Lock } from './beardGeom.ts';
import { CHIN_VALLEY, fringe } from './beardEdge.ts';
import { stacheLight } from './stache.ts';
import { BRIM_IN, BURN_TOP, COLLAR_NEAR, LIP_BAND, SEAM } from './beardTable.ts';
import type { Ctx } from './beardCtx.ts';
import { r2 } from './round.ts';

/** 首・あごの下の紙の部品 */
function edgePaper(k: Ctx) {
  const { shape, c, hem, deep, two, edge, H, holeBoth, hair } = k;
  /** あごの下へ出る毛束だけを選ぶ（あごの下の紙に重ねる分。顔の中だけの毛束を2回描かない） */
  const hanging = (list: readonly Lock[]) => list.filter(([spine, w]) => spine.some(([x, y]) => y + w * 0.3 > jawY(shape, Math.abs(x))));

  /** 首にかかる分: 高いえりの服で、毛先（あごの下へ over 出る）とえりの間に首が細く残る顔だけ。まん中から half（枠の座標）のはばで、下は服のうしろに入る */
  const nape = (over: number, half: number): Shape[] => {
    if (!hem || hem - hy(c) > over * HEAD_SY + COLLAR_NEAR) return [];
    return [fill(`M${r2(50 - half)} 58 H${r2(50 + half)} V${r2(hem + 1)} H${r2(50 - half)} Z`, deep)];
  };
  /** 毛束の紙: 顔の中の分（flow）と、あごの下へ出る分（outFlow） */
  const flows = (deep: readonly Lock[], light: readonly Lock[]) => {
    const [dark, pale] = [tuck(deep, [...deep, ...light]), tuck(light, light)];
    return { flow: two(locks(dark), locks(pale)), outFlow: two(locks(hanging(dark)), locks(hanging(pale))) };
  };

  // ---- ほおから続くひげの、あごの下へ出る紙（毛先のふち）。from = ふちのどこから出すか（s）。ふちに直角に出す
  const brim = (from: number, over: number, n: number): Shape => {
    const at = (s: number, inset: number) => edge.at(from + (1 - from) * s, inset);
    const N = 8;
    const upper: Dot[] = Array.from({ length: N + 1 }, (_, i): Dot => {
      const [x, y] = at(1 - i / N, 0);
      const inside = Math.max(y - BRIM_IN, Math.min(y - 0.3, Math.abs(x) < H ? holeBoth(x) + 0.1 : -Infinity));
      return [x, i === N ? y : inside];
    });
    const under = fringe(at, n, (s) => over * smooth(s / 0.75 + 0.08));
    return fill(twin([...upper, ...under.slice(1)]), hair);
  };
  /**
   * あごのひげ（あごひげ・口のまわりなど）の、あごの線から下のふち: 横のはし（w, jw）から真下へなめらかに続き、すぼまりながら毛先になる（右半分の点の列）。
   *   あごの上のふちと1本の線でつながる（あごの線で折れない・段にならない）。b = まん中の毛先の高さ / n = 片側の毛先の数
   */
  const tuft = (w: number, jw: number, b: number, n: number): Dot[] => {
    const at = (s: number, k: number): [number, number] => {
      const u = 1 - s ** 1.6;
      const jaw = Math.max(jw, jawY(shape, w * u));
      return [w * u, jaw + Math.max(0.3, jw + (b - jw) * (1 - u ** 1.7) ** 0.72 - jaw) * k];
    };
    const step = 1 / (n + 0.5);
    const out: Dot[] = [at(step * 0.34, 1), at(step * 0.6, 1)];
    for (let i = 0; i < n; i++) {
      if (i) out.push([...at(step * (i + 0.42), 0.9)]);
      out.push([...at(step * (i + 0.84), 1.02), 1], [...at(step * (i + 1), CHIN_VALLEY), 1]);
    }
    return [...out, at(1 - step * 0.24, 0.84), [...at(1, 1.02), 1]];
  };
  return { nape, flows, brim, tuft };
}

/** あごの紙・口を囲む輪の部品 */
function jawSheets(k: Ctx) {
  const { shape, m, c, edge, hair, stache, H, mid, holeBoth } = k;
  /** 外のふちの点の列を、顔の外まで広げて閉じる（顔の外は、顔の紙で切り抜かれる） */
  const jawPaper = (inner: readonly Dot[], cut = ''): string => twin([...inner, [32, BURN_TOP, 1], [32, c + 6, 1], [0, c + 6, 1]]) + cut;
  /**
   * あごの紙の図形: [毛束を切り抜く形（塗らない。あごのふちまで）, 塗る紙（あごの下へ出る紙のある所 = from から先は、ふちの SEAM 内側まで）]。
   *   影は、塗る紙ぜんぶでなく rim（口を囲む輪）だけが落とす（あごの線の上に影の線を出さない）。輪は塗る紙の下に置く（輪の外のふちの影が、ひげの上に出ない）
   */
  const sheets = (inner: readonly Dot[], from: number, cut = '', rim = ''): Shape[] => {
    // もみあげから続くひげは、顔の横のふちまで塗る。あごの下へ出る紙と少し重ねてから、ふちの内側へ入る（すき間を作らない）
    const burns = inner[inner.length - 1][1] < edge.at(from)[1] - 1;
    const over = burns ? 0.03 : 0;
    const foot = Array.from({ length: 9 }, (_, i): Dot => {
      const [x, y] = edge.at(from + over * 2 + ((1 - from - over * 2) * i) / 8, SEAM);
      return i === 0 || i === 8 ? [x, y, 1] : [x, y];
    });
    const [ox, oy] = edge.at(from + over, -0.3);
    const side: Dot[] = burns ? [[32, BURN_TOP, 1], [32, oy, 1], [ox, oy, 1]] : [];
    const last = inner[inner.length - 1][0];
    const all = burns ? jawPaper(inner) : twin([...inner, [last, c + 6, 1], [0, c + 6, 1]]);
    return [
      { k: 'p', d: all + cut, lift: 0 },
      ...(rim ? [fill(rim + cut, hair)] : []),
      { ...fill(twin([...inner, ...side, ...foot]) + cut, hair), lift: 0 },
    ];
  };
  /** 口を囲む輪の紙の外のふち（内のふちは、口をよける穴）: 口のまわりの肌へ影を落とす。口の両はしにも落ちる（上だけだと、両はしの肌が明るい玉に見える） */
  const lipRim = (): string => {
    /** 口の両はしの、いちばん下 */
    const side = Math.max(mid, ...[0.8, 0.87, 0.93, 0.98].map((u) => holeBoth(u * H)));
    const under = (x: number, y: number): Dot => [x, Math.min(y, jawY(shape, x) - SEAM)];
    return twin([
      ...stache.map(([x, y, k]): Dot => (k ? [x, y + 0.3, 1] : [x * 0.95, y + 0.3])),
      [H + 0.7, Math.min(m - 2.2, stache[2][1] + 2.6)],
      [H + 1.1, mid],
      under(H + 0.7, side + 0.7),
      // 舌のように途中だけ下がる口も囲めるよう、まわり（±0.2）でいちばん低い所の下を通す
      ...[0.75, 0.5, 0.25, 0].map((u) => under(u * H, Math.max(...[-0.2, -0.1, 0, 0.1, 0.2].map((k) => holeBoth(Math.min(Math.abs(u + k), 0.98) * H)), u > 0.6 ? side : -Infinity) + 1.2)),
    ]);
  };
  return { jawPaper, sheets, lipRim };
}

/** もみあげ〜ほおの線と毛束の部品 */
function cheekParts(k: Ctx) {
  const { m, edge, S, stache, mouthAt, H, lipLocks } = k;
  // ---- もみあげ〜ほおのひげ（フル・長い・無精ひげ）: まん中（鼻の下）→ 口の角の横 → ほお → もみあげの上
  const cheekLine = (drop: number): Dot[] => {
    const burn = (y: number, w: number): Dot => {
      const [x, h] = edge.at(edge.sAt(y), w);
      return [x, h];
    };
    const [ex] = edge.at(edge.sAt(m - 2));
    const dip = Math.max(S + 1, S + (ex - S) * 0.4);
    // 内側の濃い面（drop > 0）のふちも、口をよける穴を横切らない（角の上がった口で、穴の中に色が残る）
    const lipDrop = Math.min(drop, LIP_BAND - 0.4);
    const corner = Math.min(...[0.6, 0.8, 0.95].flatMap((u) => [mouthAt(u * H)[0], mouthAt(-u * H)[0]])) - 0.3;
    return [
      ...stache.map(([x, y, k]): Dot => (k ? [x, y + lipDrop, 1] : [x, y + lipDrop])),
      [S * 0.94, Math.min(m - 2.6 + drop, stache[2][1] + 2 + drop, drop > 0 ? corner : Infinity)],
      [dip, m - 1.7 + drop],
      burn(m - 6 + drop, 5.4 - drop),
      burn(m - 11 + drop, 3.6 - drop * 0.6),
      burn(m - 15 + drop, 2.6 - drop * 0.6),
      [edge.at(0)[0] - 0.5, BURN_TOP + 0.2 + drop, 1],
    ];
  };
  /** ほおの毛束（フル・長い）→ [暗い紙, 明るい紙]。髪と同じ大きな紙で、片側に2枚と口ひげだけ（細い毛束を並べると、ひげだけ細かい絵に見える） */
  const cheekLocks = (): [Lock[], Lock[]] => {
    const e = (s: number, inset: number) => edge.at(s, inset);
    return [[[[e(0.34, 5.6), e(0.6, 4.8), e(0.86, 0.2)], 4.6]], [[[e(0.02, 0.6), e(0.28, 2), e(0.6, 0.8)], 3.2], ...lipLocks(stacheLight(S / 8))]];
  };
  return { cheekLine, cheekLocks };
}

/** 種類ごとのひげが使う、寸法と紙の部品の全部 */
export type Paper = Ctx & ReturnType<typeof edgePaper> & ReturnType<typeof jawSheets> & ReturnType<typeof cheekParts>;
export const paperOf = (k: Ctx): Paper => ({ ...k, ...edgePaper(k), ...jawSheets(k), ...cheekParts(k) });
