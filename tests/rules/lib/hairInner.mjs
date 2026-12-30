// 役割: 前髪の土台・毛束の先・横の髪の内の線（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import assert from 'node:assert/strict';
import { paint, raster } from '../../../src/audit/auditPaint.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { pathPoints } from '../../../src/core/geom.ts';
import { coversEars } from '../../../src/core/hairBack.ts';
import { frontFlow } from '../../../src/core/hairFlow.ts';
import { frontLock } from '../../../src/core/hairFlow/faceLock.ts';
import { RES, TONE_C, TONE_L } from './hairBase.mjs';
import { tagged } from './hairTags.mjs';

/** 塗った面の、右半分の いちばん下の点（枠の座標）と、そこから up だけ上での 右の かたまりの幅 */
export const tipOf = (art, up) => {
  const p = paint(art, 8);
  const mask = p.masks[p.keys.indexOf('hat')];
  let low = 0;
  for (let q = 0; q < mask.length; q++) if (mask[q] && q % p.size > p.size / 2) low = Math.floor(q / p.size);
  const row = low - Math.round(up * 8);
  let hi = p.size - 1;
  while (hi > 0 && !mask[row * p.size + hi]) hi--;
  let lo = hi;
  while (lo > 0 && mask[row * p.size + lo]) lo--;
  return (hi - lo) / 8;
};
/** 帯の先は、これだけ上（枠の座標 4）で この幅をこえる＝輪郭を ななめに横切って 奥へ回る。それより細い先は、髪の上に 置いた棒・とがった先に見える */
export const TIP_WIDE = { 7: 2.3, 19: 2.7 };
// ---- 前髪の決まり（前髪H〜前髪M） ----
/** 層の図形を下から順に塗って、上の紙に かくれない ふち（画素の列）を、図形ごとに出す。ふちの外が 同じ層の ほかの紙でも数える（影は、紙の重なりの ふちに 出る） */
export const openEdges = (art, key, t) => {
  const g = art.groups.find((x) => x.key === key);
  if (!g) return [];
  const N = 100 * RES;
  const masks = g.shapes.map((sh) => raster([sh], t ?? g.t, RES));
  const clip = g.mask ? raster([g.mask], g.t, RES) : null;
  const above = new Uint8Array(N * N);
  const out = [];
  for (let k = masks.length - 1; k >= 0; k--) {
    const px = [];
    for (let q = N; q < N * N - N; q++) {
      if (!masks[k][q] || above[q] || (clip && !clip[q])) continue;
      if ((!masks[k][q - 1] && !above[q - 1]) || (!masks[k][q + 1] && !above[q + 1]) || (!masks[k][q + N] && !above[q + N])) px.push(q);
    }
    for (let q = 0; q < N * N; q++) if (masks[k][q]) above[q] = 1;
    out.unshift({ shape: g.shapes[k], px });
  }
  return out;
};
/** 前髪J: 切りそろえた前髪の 帯の はしが、横の髪の上に のってよい長さ（枠の座標）。横の髪 = まん中から FRINGE_SIDE より外・こめかみより下 */
export const CUT_FRONTS = tagged('front', 'cut');
/**
 * 前髪N: 横をおろした うしろ髪と 前髪の横の毛束の間に、肌の くさびが 無い（毛束の先が ほおへ とげのように 突き出ない）。
 *   横の列ごとに 外から見て「髪 → 肌 → 髪」と ならぶ所の、たての長さ（枠の座標。左右の 長いほう）。前髪のはしと 横の髪の角にできる 浅い すき間（1.5 まで）は 数に入れない
 *   見る高さは まゆの下から あごの手前まで。まん中から SLIT_NEAR より 内がわで始まる肌は 数えない（ほおに おりる毛束だけを見る）
 */
export const SLIT = { top: 45, bottom: 72, near: 16 };
export const withoutLock = (face) => {
  const art = faceArt(face);
  if (face.front !== 33 || !coversEars(face.back)) return art;
  const lock = frontLock(face.shape).map((sheet) => sheet.d);
  const free = art.groups.find((g) => g.key === 'hairFrontFree');
  assert.equal(free.shapes.filter((c) => lock.includes(c.d)).length, lock.length, '顔まわりの 束の 紙');
  return { ...art, groups: art.groups.map((g) => (g === free ? { ...g, shapes: g.shapes.filter((c) => !lock.includes(c.d)) } : g)) };
};
export const SLIT_MAX = 2;
export const slitOf = (art) => {
  const p = paint(art, RES);
  const isHair = p.keys.map((key) => key.startsWith('hair'));
  const head = p.keys.indexOf('head');
  const rows = [0, 0];
  for (let y = SLIT.top * RES; y < SLIT.bottom * RES; y++) {
    for (const side of [0, 1]) {
      const at = (k) => p.top[y * p.size + (side ? p.size - 1 - k : k)];
      const end = (50 - SLIT.near) * RES;
      let k = 0;
      while (k < end && !isHair[at(k)]) k++;
      while (k < end && isHair[at(k)]) k++;
      const from = k;
      while (k < end && at(k) === head) k++;
      if (k < end && k > from && isHair[at(k)]) rows[side]++;
    }
  }
  return Math.max(...rows) / RES;
};
export const insideLoop = (loop, x, y) => loop.reduce((odd, [x1, y1], i) => {
  const [x2, y2] = loop[(i + 1) % loop.length];
  return (y1 > y) !== (y2 > y) && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1) ? !odd : odd;
}, false);
/** 前髪Q: 目の横（枠の高さ CHEEK_ROWS）での、顔と 横の髪の さかいの線 [右, 左]（まん中からの はば） */
export const CHEEK_ROWS = [43, 54];
export const cheekLine = (art, from = CHEEK_ROWS[0]) => {
  const p = paint(art, RES);
  return [false, true].map((flipX) => Array.from({ length: (CHEEK_ROWS[1] - from) * RES }, (_, k) => {
    const y = from * RES + k;
    let x = 58 * RES;
    while (x < p.size && ['head', 'cheek', 'eyeR', 'eyeL', 'browR', 'browL'].includes(p.keys[p.top[y * p.size + (flipX ? p.size - 1 - x : x)]])) x++;
    return x / RES - 50;
  }));
};
/** 前髪W: 生えぎわが こめかみまで 1本で続く 前髪。SMOOTH_FROM = 見はじめる高さ（おでこの横） */
export const SMOOTH_FRONTS = tagged('front', 'combed');
/**
 * 前髪X: ほおの輪郭（肌の 右のふち）に、横の髪が 作る 角が 無い。
 *   横をおろした髪の 内の線が、顔のふちと 角度を持って 交わると、そこで 肌の輪郭が 折れて、顔が 六角形・ひし形・つりがね に見える（直す前は、ほとんどの組で 24〜106 度）。
 *   測り方: 右のほお（CHEEK_TURN_BOX）を 細かく（1 に CHEEK_TURN_RES 画素）塗り、高さごとの 肌のふちを 取る。高さ y の 上 CHEEK_TURN_SPAN と 下 CHEEK_TURN_SPAN の ふちを、それぞれ 直線で 近似して、向きの差（度）を 出す。
 *   そこから、顔の紙だけの ふちの 向きの差を 引く（しかく・ベース型の えら や あごの丸みは、顔そのものの形。数えない）。肌のふちが 顔のふちと 同じ所は 見ない。
 *   数えるのは、肌のふち そのものの 折れ と、顔のふちとの ちがい の 小さい方（まっすぐな 髪の線が、丸い ほおの 手前を 通る所は 折れではない。顔の形どおりに 曲がる所も 折れではない）
 *   姫カット（23）は、ほおの手前で 水平に 切る 板（切り口の角が その髪型）なので 見ない
 */
export const CHEEK_TURN_RES = 32;
export const CHEEK_TURN_BOX = { x: 58, y: 46, span: 28 };
export const CHEEK_TURN_ROWS = [51, 70];
export const CHEEK_TURN_SPAN = 0.7;
export const CHEEK_TURN_MAX = 20;
export const CHEEK_TURN_SKIN = ['head', 'cheek', 'eyeR', 'eyeL', 'browR', 'browL', 'nose', 'mouth'];
/** 行 a〜b の ふちを 直線で 近似した 傾き（下へ 1 画素で 外へ いくつ） */
export const slopeOf = (xs, a, b) => {
  let [n, sy, sx, syy, sxy] = [0, 0, 0, 0, 0];
  for (let k = a; k <= b; k++) { n++; sy += k; sx += xs[k]; syy += k * k; sxy += k * xs[k]; }
  return (n * sxy - sy * sx) / (n * syy - sy * sy);
};
export const turnEdge = (isIn) => {
  const size = CHEEK_TURN_BOX.span * CHEEK_TURN_RES;
  return Array.from({ length: size }, (_, y) => { let x = 0; while (x < size && isIn(y * size + x)) x++; return x; });
};
// ---- 前髪Y 再点検 4 回目: 影は 肌の上にだけ・束の切れはし・分け目・つんつん・くるくる × ボブ（形のデータだけで見る。髪の座標）
/** 点が 形の中か（重なりを 数える塗り。向きの ちがう輪が 重なった所は 打ち消し合って ぬける） */
export const windsIn = (d, x, y) => {
  let n = 0;
  for (const loop of pathPoints(d, 16)) for (let i = 0; i < loop.length; i++) {
    const [[ax, ay], [bx, by]] = [loop[i], loop[(i + 1) % loop.length]];
    if (ay <= y !== by <= y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) n += by > ay ? 1 : -1;
  }
  return n !== 0;
};
export const freeOf = (kind) => frontFlow(kind, TONE_C, TONE_L).free;
/** 直す前の つんつんの、額へ 垂れる 1 本（髪の座標） */
export const OLD_SPIKE_DROP = 'M50.2 30.81 C50.1 33.4 49 36.6 46.4 39 C47.9 36 48.6 30.6 42 31.5 L44 28 L50 28 Z';
