// 役割: 玉の座り方・つなぎの紙の色の段・毛先のとがり（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint, raster } from '../../../src/audit/auditPaint.ts';
import { RES, SIZE, STAGE_BOX, STAGE_SIZE, flipX, splitHair } from './hairBase.mjs';
import { BACK9_isCurl } from './hairTied.mjs';

/**
 * 頭の上の 玉が、頭の線の 所で どう 見えるか。kind の 玉を 塗り、頭の紙（前髪・頭に 沿う面）に かくれずに 見えている 所だけを 見る。
 *   seat = 頭の線の所の 玉の 幅 ÷ いちばん 広い所の 幅（左右の ふちが 両方とも 見えている いちばん 下の 高さで 測る。1 に 近いと、頭に めりこんだ 半分の 玉・皿・ふたの つまみに 見える）
 *   shown = 玉の 見えている 面積の 割合
 */
export const BACK9_SEAT_BOX = { x: 32, y: -12, span: 36 };
export const BACK9_SEAT_RES = 8;
export const BACK9_seat = (art) => {
  const cut = splitHair(art);
  const p = paint(cut, BACK9_SEAT_RES, BACK9_SEAT_BOX);
  const size = BACK9_SEAT_BOX.span * BACK9_SEAT_RES;
  const layers = cut.groups.map((g, i) => (String(g.key).startsWith('hairBehind#') ? [i, g.shapes[0]] : null)).filter(Boolean);
  const at = layers[layers.findIndex(([, sh]) => BACK9_isCurl(sh)) - 1][0];
  const [ball, over] = [p.masks[at], new Set([at, ...layers.filter(([, sh]) => BACK9_isCurl(sh)).map(([i]) => i)])];
  let [wide, seat, all, seen] = [0, 0, 0, 0];
  for (let y = 0; y < size; y++) {
    const row = Array.from({ length: size }, (_, x) => y * size + x).filter((q) => ball[q]);
    if (!row.length) continue;
    all += row.length;
    seen += row.filter((q) => over.has(p.top[q])).length;
    if (![row[0], row.at(-1)].every((q) => over.has(p.top[q]))) continue;
    seat = row.length;
    wide = Math.max(wide, row.length);
  }
  return { seat: wide ? seat / wide : 1, shown: seen / all };
};
/** 頭の てっぺんを ふつうの 高さで おおう 前髪（前髪なし・ぱっつん・オールバック・センターパート） */
export const BACK9_SEAT_FRONTS = [0, 3, 15, 31];
export const BACK9_SEAT_MAX = 0.92;
/**
 * 前髪の横の つなぎの紙の先が、耳の高さで、ちがう色の 横の髪の上に のっている長さ（枠の座標）。短い丸い先・葉が 貼ってあるように見える。
 *   いまの つなぎの紙は、うしろ髪の横の面に合わせて ほおの下まで 1枚で 下りる（hairFlow.ts の join）ので、耳の高さに 先が 無い。
 *   耳の高さで 終わる 短い つなぎ（直す前の形 OLD_JOIN）に 戻ると、ここで 出る。
 *   顔の紙の上に のっている所は 数えない（顔の手前の髪が、顔のふちに 沿って ほおへ 下りるのは 髪の形。先が 束の上に 貼ってあるのは、顔の外の所）
 */
export const TONE_BOX = { x0: 70, x1: 82, y0: 47, y1: 58 };
/**
 * いちばん手前の つなぎの紙（hairFrontFree の、ふちどりの線 1.2 の 最後の図形。とかした 筋は この上に のる）を、右半分の形 d に 替えた絵。反例を作る。
 *   つなぎの紙の すぐ下の「足す紙」（ほおを おおう紙・姫カットの 角を 丸める紙。ふちどりの線が ふつうの紙 0.4 より 細い）も 外す（直す前の絵には 無い紙）
 */
export const swapJoin = (art, d) => ({
  ...art,
  groups: art.groups.map((g) => {
    if (g.key !== 'hairFrontFree') return g;
    const own = g.shapes.filter((sh) => !(sh.w < 0.4));
    const at = own.map((sh) => sh.w).lastIndexOf(1.2);
    return { ...g, shapes: own.map((sh, i) => (i === at ? { ...sh, d: `${d} ${flipX(d)}` } : sh)) };
  }),
});
export const TONE_MAX = 0.8;
export const toneStep = (art) => {
  const cut = splitHair(art);
  const p = paint(cut, RES);
  const fill = p.keys.map((k) => (String(k).startsWith('hairOver#') ? cut.groups.find((g) => g.key === k).shapes[0].f : null));
  // つなぎの紙の色 = 髪の色（前髪の土台の色）
  const own = art.groups.find((g) => g.key === 'hairFront').shapes[0].f;
  const head = p.masks[p.keys.indexOf('head')];
  let n = 0;
  for (let x = TONE_BOX.x0 * RES; x < TONE_BOX.x1 * RES; x++) for (let y = TONE_BOX.y0 * RES; y < TONE_BOX.y1 * RES; y++) {
    const [a, b] = [p.top[y * SIZE + x], p.top[(y + 1) * SIZE + x]];
    // 顔の紙の上・顔のふちの すぐ外（足す紙が 顔のふちを おおう分。1 画素より 細い）は 数えない
    if (a >= 0 && b >= 0 && p.keys[a] === 'hairFrontFree' && !head[y * SIZE + x] && !head[y * SIZE + x - 1] && fill[b] && fill[b] !== own) n++;
  }
  return n / RES;
};
export const RIM_TOP = 32;
export const rimIn = (art) => {
  const mask = (key) => { const g = art.groups.find((it) => it.key === key); return raster(g.shapes, g.t, RES); };
  const [over, front] = [mask('hairOver'), mask('hairFront')];
  for (let y = 0; y < SIZE; y++) for (let x = SIZE - 1; x > SIZE * 0.6; x--) if (over[y * SIZE + x]) {
    let edge = SIZE - 1;
    while (edge > 0 && !front[y * SIZE + edge]) edge--;
    return { top: y / RES, inside: (edge - x) / RES };
  }
  return { top: 100, inside: 0 };
};
/** ショートボブの すそで、横の髪の 内がわに 見えている うしろの紙（濃い三角・段）の面積 */
export const hemInside = (art) => {
  const p = paint(art, RES);
  let n = 0;
  for (let y = 58 * RES; y < 72 * RES; y++) for (let x = 61 * RES; x < 82 * RES; x++) if (p.keys[p.top[y * SIZE + x]] === 'hairBehind') n++;
  return n / RES ** 2;
};
/** 下ろした束（右の 1枚）の 毛先の、平らな すその はば */
export const bluntness = (sh, t) => {
  const m = raster([{ ...sh, d: sh.d.match(/^M[^M]*/)[0] }], t, RES, STAGE_BOX);
  const low = Math.floor(m.lastIndexOf(1) / STAGE_SIZE);
  // 列ごとの 下のはしが、いちばん下から 1.2 までに ある 列の数 = 平らな すその はば
  let n = 0;
  for (let x = 0; x < STAGE_SIZE; x++) for (let y = low; y > low - 1.2 * RES; y--) if (m[y * STAGE_SIZE + x]) { n++; break; }
  return n / RES;
};
export const FLAT_TIP = 5.5;
export const lowOf = (sh, t) => Math.floor(raster([sh], t, RES, STAGE_BOX).lastIndexOf(1) / STAGE_SIZE) / RES + STAGE_BOX.y;
/** ウルフの えりあし: 右がわで、いちばん下から 5 上までに 分かれて見える 毛先の数 */
export const napeTips = (art) => {
  const g = art.groups.find((it) => it.key === 'hairOver');
  const m = raster(g.shapes, g.t, RES, STAGE_BOX);
  const low = Math.floor(m.lastIndexOf(1) / STAGE_SIZE);
  let most = 0;
  for (let y = low - 5 * RES; y <= low; y++) {
    let runs = 0;
    for (let x = STAGE_SIZE / 2; x < STAGE_SIZE; x++) if (m[y * STAGE_SIZE + x] && !m[y * STAGE_SIZE + x - 1]) runs++;
    most = Math.max(most, runs);
  }
  return most;
};
export const lumaOf = (c) => [1, 3, 5].reduce((sum, i, k) => sum + parseInt(c.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0);
