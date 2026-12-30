/**
 * 役割: 生えぎわからとかし上げる髪（アップバング・オールバック・おでこ出し・かきあげ）の土台と毛束
 * 入出力: comb(path, cuts, tones, …) → 生えぎわの影を落とす紙 ＋ 髪の色の土台（comb の印つき）/ locks(path, COMB_LOCKS[番号]) → その上に重ねる明るさのちがう毛束
 *   above(path) → 生えぎわより上の範囲（紙の within に渡す）/ whole(path) → 右半分の生えぎわを左右ひと続きに
 */
import { flip, mirrorBack, pathPoints } from '../geom.ts';
import { LOCK_LIFT, r2, type Sheet, type Tone } from './sheet.ts';

/** 生えぎわの線（髪の座標）の t（0〜1）の点を、下敷きのふちの外（内の方へ push）まで下ろした点。とかした毛束と筋の根もとは、どれもこの線の上にそろえる */
const combRoot = (path: string): ((t: number, push: number) => [number, number]) => {
  const pts = pathPoints(path, 24)[0].map(([x, y]) => [0.9346 * x + 3.271, 0.9434 * y + 2.83] as const);
  return (t, push) => {
    const f = Math.min(pts.length - 1.001, Math.max(0, t * (pts.length - 1)));
    const i = Math.floor(f);
    const [[ax, ay], [bx, by]] = [pts[i], pts[i + 1]];
    const [x, y] = [ax + (bx - ax) * (f - i), ay + (by - ay) * (f - i)];
    const d = Math.hypot(50 - x, 47 - y);
    return [x + ((50 - x) / d) * push, y + ((47 - y) / d) * push];
  };
};
/** 生えぎわ（path。右のもみあげから左のもみあげまで）より上の、髪の面の範囲。毛束の影をおでこ・耳へ出さない */
export const above = (path: string): string => {
  const root = combRoot(path);
  const pts = Array.from({ length: 97 }, (_, k) => root(k / 96, 1));
  const [a, b] = [pts[0], pts[96]];
  const side = ([x, y]: readonly [number, number]) => (x > 50 ? [[76.4, y], [79, 43], [82, -20]] : [[23.6, y], [21, 43], [18, -20]]);
  return `M${[...pts, ...side(b), ...side(a).reverse()].map(([x, y]) => `${r2(x)} ${r2(y)}`).join(' L')} Z`;
};

/** 生えぎわの線を刻む数 */
const ROOT_STEPS = 48;
/** とかした毛束の外のはしの限り（髪の座標。まん中からの横の距離） */
const COMB_HALF = 31.5;
/** とかした毛束の影を落とす紙の、もみあげのはしを内へにがす量（生えぎわの線の区切り1つを 1 として） */
const CAST_IN = 0.6;
/**
 * 生えぎわからとかし上げる毛束。根もとの切り口は生えぎわの線そのもの（となりの毛束とつながって、1本のなめらかな生えぎわに見える）。
 *   path = 生えぎわ（hairFront.ts の HAIRLINES。髪の座標）/ cuts = 毛束の境目（線の 0〜1。奥から手前の順の並び）/ tones = 色
 *   drift = 毛先へ向かう間の曲がり [横, たて]（進んだ長さの2乗にかける）
 *   part = まん中の分け目のはばの半分（左右の紙の間をあけて、分け目の線を見せる。生えぎわでは 1 点にとじる。even のときだけ）
 *   even = 線が右半分（こめかみ → まん中）のとき、左右で1枚にする
 *   生えぎわの影は、いちばん下に敷く1枚（全部の毛束を合わせた形）だけが落とす。ここで作るのは、髪の色の土台だけ。明るさのちがう毛束は、locks が影のある紙でこの上に重ねる
 *   下敷き（同じ土台を頭の大きさで敷いた紙。draw.ts の hairFill）は、土台より少し内がわにのぞいて、濃いふちに見える。根もとをその外まで下ろしてかくす
 */
export function comb(path: string, cuts: readonly number[], tones: readonly Tone[], { drift = [0, 0] as readonly [number, number], even = true, len = 30, part = 0 } = {}): Sheet[] {
  const segs = (path.match(/C/g) ?? []).length;
  const root = combRoot(path);
  // 向き: まん中はまっすぐ上へ・横ほど外へ開く。こめかみより下（もみあげ）は、頭の横に沿って上へ
  const edge = ([x, y]: readonly [number, number]) => {
    const low = Math.min(1, Math.max(0, (y - 38) / 14));
    const a = Math.min(1.5, Math.atan2(x - 50, 58 - y)) * (1 - 0.8 * low);
    const bend = Math.min(1, Math.max(0, (44 - y) / 12));
    // 左右で1枚にする髪は、まん中の境目をまっすぐ上へ（曲げると左右がまん中で重なり、重なった所がぬけて細い線に見える）
    const lean = drift[0] * bend * (even ? Math.min(1, Math.abs(x - 50) / 12) : 1);
    const at = (s: number) => [x + Math.sin(a) * s + (lean - 0.007 * Math.sin(a)) * s * s, y - Math.cos(a) * s + drift[1] * bend * s * s] as const;
    // 髪の輪郭（まん中から 30 まで）のすぐ外で止める。見えない所まで長くのばすと、帽子の横の丸い切り抜き（hatSide.ts）がそれを髪の幅に数えて、弧が横へ広がりすぎる
    let end = len;
    while (end > 4 && Math.abs(at(end)[0] - 50) > COMB_HALF) end -= 0.5;
    return [0, end * 0.25, end * 0.6, end].map(at);
  };
  const p = ([x, y]: readonly [number, number]) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
  // 根もとの切り口は、どの毛束も同じ線の上（同じ刻みの点と毛束の境目をひろう。つぎ目に段を作らない・分け目の角をななめに切らない）
  const sheetOf = (a: number, b: number): string => {
    const inner = Array.from({ length: ROOT_STEPS - 1 }, (_, k) => (k + 1) / ROOT_STEPS).concat(cuts).filter((t, i, all) => t > a + 1e-6 && t < b - 1e-6 && all.findIndex((v) => Math.abs(v - t) < 1e-6) === i).sort((x, y) => x - y);
    const roots = [a, ...inner, b].map((t) => root(t, 1));
    const [up, down] = [edge(roots[roots.length - 1]).map(([x, y], i) => [x + (part && b === 1 ? part * Math.min(1, i) : 0), y] as const), edge(roots[0])];
    const d = `M${roots.map(p).join(' L')} C${p(up[1])} ${p(up[2])} ${p(up[3])} L${p(down[3])} C${p(down[2])} ${p(down[1])} ${p(down[0])} Z`;
    return even ? `${d} ${flip(d)}` : d;
  };
  const list = cuts.slice(1).map((to, i): Sheet => ({ tone: tones[i % tones.length], d: sheetOf(Math.min(cuts[i], to), Math.max(cuts[i], to)), lift: 0 }));
  // 影を落とす紙は、もみあげのはしを CAST_IN だけ内へにがす（はしの影が、こめかみから耳の前まで定規で引いたような線に見える）
  const [first, last] = [Math.min(...cuts), Math.max(...cuts)];
  const ease = (t: number) => Math.min(even ? last : last - CAST_IN / segs, Math.max(first + CAST_IN / segs, t));
  const cast = sheetOf(ease(first), ease(last));
  return [{ tone: 0, d: cast, lift: 0.6 }, ...list].map((s) => ({ ...s, comb: true }) as Sheet);
}

/** 右半分の生えぎわ → 右のもみあげから左のもみあげまで */
export const whole = (path: string): string => `${path} ${mirrorBack(path)}`;
const LOCK_RISE = 0.62;
/**
 * とかし上げた髪の毛束 [根もとのはし, はし（どちらも生えぎわの線の 0〜1）, 先 x, y]。左の外から → 右の外から、まん中へ重ねる。
 *   頭の丸みに沿って1方向に曲がり、頭頂へ向かって細くなって髪の中で消える。太さ・長さ・間はふぞろいで、左右もちがえる
 *   （ふちがまっすぐな帯・頭の輪郭で四角く切れる帯は、ガラスに映った光・帽子のしまに見える。先は頭の輪郭より内で終わらせ、ふちは弧にする ＝ 決まり F40）
 */
export const COMB_LOCKS: Readonly<Record<number, readonly (readonly [number, number, number, number])[]>> = {
  13: [[0.9, 0.77, 39, 19], [0.78, 0.62, 44, 17.6], [0.63, 0.5, 54, 16.6], [0.14, 0.05, 74.6, 25], [0.27, 0.14, 72.4, 17], [0.4, 0.26, 67, 15]],
  15: [[0.9, 0.77, 36.4, 22], [0.78, 0.62, 45.6, 17.8], [0.63, 0.5, 56, 16.8], [0.14, 0.05, 72.6, 27], [0.27, 0.14, 68.6, 22], [0.4, 0.26, 60.8, 19.4]],
  16: [[0.92, 0.82, 33.6, 24], [0.82, 0.68, 43.6, 19.4], [0.69, 0.57, 54, 18], [0.13, 0.04, 69.8, 29], [0.23, 0.13, 68, 22.6], [0.36, 0.22, 61.4, 19.2]],
  17: [[0.92, 0.8, 34.2, 25.2], [0.8, 0.65, 44, 19.4], [0.66, 0.54, 55, 18.2], [0.13, 0.04, 72, 28], [0.24, 0.13, 67.8, 23.4], [0.38, 0.23, 61.6, 19.4]],
  35: [[0.92, 0.8, 30.6, 22], [0.8, 0.68, 37.4, 17.8], [0.69, 0.59, 42.2, 16.2], [0.13, 0.05, 78, 37], [0.24, 0.13, 77.6, 30], [0.37, 0.24, 75.4, 22], [0.54, 0.37, 74.5, 23]],
};
/** とかし上げた髪の毛束（COMB_LOCKS）を、1本ずつの紙にして重ねる。comb の印は付けない: つなぎの紙（join）の上にのせる（下に敷くと、つなぎの紙の上のはしが毛束を切って「く」の字に折れて見える） */
export const locks = (path: string, list: readonly (readonly [number, number, number, number])[]): Sheet[] => {
  const root = combRoot(path);
  const area = above(path);
  return list.map(([a, b, tx, ty], i): Sheet => {
    const roots = Array.from({ length: 9 }, (_, k) => root(a + ((b - a) * k) / 8, 1));
    // 根もとの向き: まん中はまっすぐ上・横ほど外へ開く。そこから先へ曲がる
    const bend = ([x, y]: readonly [number, number]) => {
      const [len, out] = [Math.hypot(tx - x, ty - y) * LOCK_RISE, Math.atan2(x - 50, 58 - y) * 0.5];
      return `${r2(x + Math.sin(out) * len)} ${r2(y - Math.cos(out) * len)}`;
    };
    const p = ([x, y]: readonly [number, number]) => `${r2(x)} ${r2(y)}`;
    return { tone: i % 2 ? 2 : 1, lift: LOCK_LIFT, within: area, d: `M${roots.map(p).join(' L')} Q${bend(roots[8])} ${tx} ${ty} Q${bend(roots[0])} ${p(roots[0])} Z` };
  });
};
