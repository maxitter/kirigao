// 役割: 結ぶ髪・編む髪・おだんごの、結び目・束・編み目・玉（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint, raster } from '../../../src/audit/auditPaint.ts';
import { hy } from '../../../src/core/base.ts';
import { RES, SIZE, STAGE_BOX, STAGE_SIZE, isHair, isTie, splitHair } from './hairBase.mjs';
import { tagged } from './hairTags.mjs';

/** 頭の上の おだんご（おだんご・ハーフアップ・ゆるおだんご）: 玉 1 枚 ＋ 影なしの すじ 2 本 だけ。付け根は 頭の うしろに かくれるので、ゴムを 見せない */
export const BACK9_TOPS = tagged('back', 'oneTopBall');
/** おだんごの 玉の中の すじ（紙に 刷った 印。影なし）と、その下の 玉の紙（うしろ髪の 奥の層 behind の中） */
export const BACK9_isCurl = (sh) => sh.k === 'p' && sh.lift === 0;
export const BACK9_ballOf = (behind) => behind[behind.findIndex(BACK9_isCurl) - 1];
/** 束を 下ろす 結ぶ髪型で、見えている結び目が これより小さければ きず（枠の座標の平方） */
export const TIE_SEEN = 1.6;
export const tieFaults = (art, want) => {
  const cut = splitHair(art);
  const p = paint(cut, RES);
  const seen = cut.groups.map((g, i) => (isHair(g.key) && g.shapes.length === 1 && isTie(g.shapes[0]) ? i : -1)).filter((i) => i >= 0).map((i) => p.top.reduce((n, t) => n + (t === i ? 1 : 0), 0) / RES ** 2);
  const out = seen.filter((a) => a < TIE_SEEN).map((a) => `結び目が ${a.toFixed(1)}□ しか見えない`);
  if (seen.length < want) out.push(`結び目が ${seen.length} 個（${want} 個 要る）`);
  return out;
};
/** 低い位置で結ぶ・編む髪が、首から これより はなれていたら きず（枠の座標） */
export const NAPE_GAP = 1.5;
/** あごのすぐ下の高さで、首の横に うなじの髪が ふれているか。ふれていなければ、束は 耳の下・ほおの横から 生えて見える */
export const napeFaults = (art) => {
  const p = paint(art, RES);
  const at = (key) => p.keys.indexOf(key);
  const hair = new Set(p.keys.flatMap((k, i) => (isHair(k) ? [i] : [])));
  const out = [];
  for (const side of [-1, 1]) {
    const col = (d) => Math.floor((50 + side * d) * RES);
    let y = 60 * RES;
    while (y < SIZE && p.masks[at('head')][y * SIZE + col(11)]) y++;
    y += 2;
    let d = 10.5;
    while (d < 40 && !hair.has(p.top[y * SIZE + col(d)])) d += 1 / RES;
    if (d - 10.5 > NAPE_GAP) out.push(`${side < 0 ? '左' : '右'}: 首の横（高さ ${(y / RES).toFixed(1)}）に うなじの髪が無い（${d < 40 ? `${(d - 10.5).toFixed(1)} はなれている` : 'どこにも無い'}）`);
  }
  return out;
};
/** 高い所で結んだ束の 先の高さ（枠の座標）。これより上で終わると、垂れた耳・角に見える */
export const TAIL_LOW = 70;
export const tailEnd = (art, key) => {
  const p = paint(art, RES);
  const i = p.keys.indexOf(key);
  return i < 0 ? 0 : p.top.reduce((low, t, q) => (t === i ? Math.max(low, (Math.floor(q / SIZE) + 1) / RES) : low), 0);
};
/** 深くかぶる帽子が 髪を切る高さより上に、見えている髪の面積（枠の座標の平方） */
export const overHat = (art) => {
  if (art.hatY === null) return 0;
  const p = paint(art, RES);
  const end = Math.floor((hy(art.hatY) - 0.5) * RES) * SIZE;
  let n = 0;
  for (let q = 0; q < end; q++) if (p.top[q] >= 0 && isHair(p.keys[p.top[q]])) n++;
  return n / RES ** 2;
};
/** 編み目 1つの、長い向きと 短い向きの比（丸は 1）と、かたむき（正は 右下がり）。塗った画素の ちらばりから出す */
export const leanOf = (sh, t) => {
  const mask = raster([sh], t, RES);
  let [n, mx, my] = [0, 0, 0];
  for (let q = 0; q < mask.length; q++) if (mask[q]) [n, mx, my] = [n + 1, mx + (q % SIZE), my + Math.floor(q / SIZE)];
  [mx, my] = [mx / n, my / n];
  let [xx, yy, xy] = [0, 0, 0];
  for (let q = 0; q < mask.length; q++) if (mask[q]) [xx, yy, xy] = [xx + ((q % SIZE) - mx) ** 2 / n, yy + (Math.floor(q / SIZE) - my) ** 2 / n, xy + ((q % SIZE) - mx) * (Math.floor(q / SIZE) - my) / n];
  const [mid, off] = [(xx + yy) / 2, Math.hypot((xx - yy) / 2, xy)];
  return { ratio: Math.sqrt((mid + off) / (mid - off)), lean: Math.sign(xy) };
};
/** 編み目の列（上から。片側ぶん）の きず: 丸い目・かたむきが 左右 交互でない目 */
export const BRAID_RATIO = 1.25;
export const braidFaults = (list, t) => {
  const leans = list.map((sh) => leanOf(sh, t));
  const out = leans.flatMap(({ ratio }, i) => (ratio < BRAID_RATIO ? [`${i + 1} 目が 丸い（長さの比 ${ratio.toFixed(2)}）`] : []));
  for (let i = 1; i < leans.length; i++) if (leans[i].lean === leans[i - 1].lean) out.push(`${i + 1} 目の かたむきが、前の目と 同じ`);
  if (list.length < 5) out.push(`編み目が ${list.length} つ`);
  return out;
};
export const swirlOf = (art) => {
  const cut = splitHair(art);
  // 頭の てっぺんの おだんごは 枠（アイコン）の上へ 出る。舞台に写る 上のはし（-12）まで 塗る
  const p = paint(cut, RES, { x: 0, y: -14, span: 100 });
  // 低めのおだんごの 玉は 服の手前の 層（hairShoulder）に ある
  const loose = (key) => /^hair(Behind|Shoulder)#/.test(String(key));
  // おだんごの紙: すじの すぐ下の 紙。すじが 無ければ、頭に沿う面・うなじの紙（どれも 面積が ずっと大きいか、上のはしが まん中 x = 50 から始まる）を のぞいた、はじめの紙
  const curl = cut.groups.findIndex((g) => loose(g.key) && BACK9_isCurl(g.shapes[0]));
  const first = curl > 0 ? curl - 1 : cut.groups.findIndex((g) => String(g.key).startsWith('hairBehind#') && !(g.shapes[0].k === 'p' && g.shapes[0].d.startsWith('M50 ')));
  let [all, other] = [0, 0];
  for (let q = 0; q < SIZE * SIZE; q++) {
    if (!p.masks[first][q] || p.top[q] < 0 || !loose(p.keys[p.top[q]])) continue;
    all++;
    if (p.top[q] > first && !isTie(cut.groups[p.top[q]].shapes[0])) other++;
  }
  return all ? other / all : 0;
};
/** えりあしの 外のはしが、上より これ以上 外へ開いたら きず（枠の座標） */
export const FLARE_MAX = 1.5;
export const napeFlare = (art) => {
  const p = paint(art, RES);
  let [least, worst] = [Infinity, 0];
  for (let y = 67 * RES; y < 92 * RES; y++) {
    let far = 0;
    for (let x = SIZE / 2; x < SIZE; x++) if (p.top[y * SIZE + x] >= 0 && isHair(p.keys[p.top[y * SIZE + x]])) far = (x + 1) / RES - 50;
    if (!far) continue;
    worst = Math.max(worst, far - least);
    least = Math.min(least, far);
  }
  return worst;
};
export const strandOf = (art, key, i) => {
  const g = art.groups.find((it) => it.key === key);
  const knotAt = g.shapes.find(isTie).d.match(/-?[\d.]+/g).map(Number);
  // 左右の対は 1つのパスで、はじめの輪が 右
  return { strand: { ...g.shapes[i], d: g.shapes[i].d.match(/^M[^M]*/)[0] }, knot: { k: 'c', x: (knotAt[0] + knotAt[4]) / 2, y: (knotAt[1] + knotAt[5]) / 2, r: 0.4, f: '#000' }, t: g.t };
};
/** 束の太さ: 結び目から 1 ずつ はなれた輪ごとに、紙の中に入る いちばん大きい円の 直径（曲がる束でも、向きに よらず測れる） */
export const girth = ({ strand, knot, t }) => {
  const [paperMask, spot] = [raster([strand], t, RES, STAGE_BOX), raster([knot], t, RES, STAGE_BOX)];
  let [n, kx, ky] = [0, 0, 0];
  spot.forEach((v, q) => { if (v) [n, kx, ky] = [n + 1, kx + (q % STAGE_SIZE), ky + Math.floor(q / STAGE_SIZE)]; });
  const inside = [];
  const edge = [];
  paperMask.forEach((v, q) => {
    if (!v) return;
    const at = [q % STAGE_SIZE, Math.floor(q / STAGE_SIZE)];
    if (paperMask[q - 1] && paperMask[q + 1] && paperMask[q - STAGE_SIZE] && paperMask[q + STAGE_SIZE]) inside.push(at);
    else edge.push(at);
  });
  const rings = [];
  for (const [x, y] of inside) {
    let near = Infinity;
    for (const [ex, ey] of edge) near = Math.min(near, (ex - x) ** 2 + (ey - y) ** 2);
    const r = Math.floor(Math.hypot(x - kx / n, y - ky / n) / RES);
    rings[r] = Math.max(rings[r] ?? 0, (2 * Math.sqrt(near)) / RES);
  }
  return Array.from(rings, (v) => v ?? 0);
};
/** ゴムのすぐ先（2〜4）の太さは、いちばん太い所の これ以下。いちばん太い所は 結び目から これより先 */
export const NECK_SHARE = 0.66;
export const SWELL_FROM = 8;
export const rootFaults = (it) => {
  const w = girth(it);
  const most = Math.max(...w);
  const out = [];
  if (Math.max(w[2], w[3]) > most * NECK_SHARE) out.push(`ゴムのすぐ先が もう太い（いちばん太い所の ${(Math.max(w[2], w[3]) / most).toFixed(2)}）`);
  if (w.indexOf(most) < SWELL_FROM) out.push(`ゴムから ${w.indexOf(most)} の所が いちばん太い`);
  return out;
};
/** 毛先の数: 紙の いちばん下から 上へ 6 までの どこかの高さで、いくつに分かれているか */
export const tipsOf = ({ strand, t }) => {
  const m = raster([strand], t, RES, STAGE_BOX);
  const low = Math.floor(m.lastIndexOf(1) / STAGE_SIZE);
  let most = 0;
  for (let y = low - 6 * RES; y <= low; y++) {
    let runs = 0;
    for (let x = 1; x < STAGE_SIZE; x++) if (m[y * STAGE_SIZE + x] && !m[y * STAGE_SIZE + x - 1]) runs++;
    most = Math.max(most, runs);
  }
  return most;
};
/** ハーフツインの束と 頭・おろした髪の間に見える 背景の面積（右半分。束の高さの中で、いちばん外の髪より 内側） */
export const gapInside = (art) => {
  const p = paint(art, RES);
  let n = 0;
  for (let y = 24 * RES; y < 66 * RES; y++) {
    let x = SIZE - 1;
    while (x > SIZE / 2 && p.top[y * SIZE + x] < 0) x--;
    for (; x > SIZE / 2; x--) if (p.top[y * SIZE + x] < 0) n++;
  }
  return n / RES ** 2;
};
