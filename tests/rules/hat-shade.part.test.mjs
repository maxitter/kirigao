// 役割: かぶり物の影・ヘッドホンのバンド・リボンと結び目のすき間
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-shade.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { sym as symOf } from '../../src/core/geom.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { liftOf as castLift, shadowLayers as castLayers } from '../../src/core/paper.ts';
import { applyT, every, gray } from './lib/hairBase.mjs';
import { HOLE_FILL } from './lib/hairHatSide.mjs';

/**
 * 紙のふちの すぐ下に、影の うすい所が 何単位 出るか（図形の座標。0 以下なら、ふちの すぐ下が いちばん濃い）。
 *   影は 塗りと線に 別々に濃さが付くので、影のふちから 線の幅（紙の線の太さ + 影の太らせ）の内だけが 二重に濃い。紙のふちが それより深い所に来ると、うすい所が先に出て、濃い線が はなれて見える
 */
const paleGap = (s, g) => {
  const [o, ex, ey] = [[0, 0], [1, 0], [0, 1]].map((pt) => applyT(g.t, pt));
  const [sx, sy] = [ex[0] - o[0], ey[1] - o[1]];
  const w = s.s ? (s.w ?? 1) : 0;
  return Math.max(...[true, false].flatMap((fine) => castLayers(castLift(s, g.lift), fine).map((l) => Math.hypot(l.dx / sx, l.dy / sy) - (w + l.grow / 2))));
};
const PALE_MAX = 0.1;
/** つばの紙（帽子の番号 → 何枚目か） */
const BRIM_AT = { 1: 2, 4: 0, 5: 0, 13: 2, 16: 0, 17: 0 };
test('F351｜帽㉖かぶり物の紙の影は、紙のふちの すぐ下が いちばん濃い（濃い線が ふちから はなれて 1本 引いてあるように 見えない。帽子の全部 × 髪のある頭・髪の無い頭）。つばの影は、つばのある帽子の全部で 同じ付き方', () => {
  const bad = [];
  let seen = 0;
  for (const kind of every('hat')) for (const front of [8, 0]) {
    const g = faceArt({ ...BASE, hat: kind, front, back: 0 }).groups.find((x) => x.key === 'hat');
    // 穴を うめる髪は、影が 全部 帽子の紙の下に かくれる
    for (const [i, s] of (g?.shapes ?? []).entries()) if (s.f && castLift(s, g.lift) > 0 && s.d !== HOLE_FILL) {
      seen++;
      if (paleGap(s, g) > PALE_MAX) bad.push(`${HAT_NAMES[kind]} × 前髪 ${front} の ${i} 枚目: ${paleGap(s, g).toFixed(2)}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen > 60, `見た紙 ${seen}`);
  for (const [kind, i] of Object.entries(BRIM_AT)) { const s = hat(Number(kind), '#888888').front[i]; assert.deepEqual([s.s === s.f, s.w], [true, 1.2], HAT_NAMES[kind]); }
  // 検査が効いている: ふちの線の無い だ円の つば・線の細い 帯（髪の無い頭）
  const [worn, bare] = [8, 0].map((front) => faceArt({ ...BASE, hat: 5, front, back: 0 }).groups.find((x) => x.key === 'hat'));
  assert.ok(paleGap({ k: 'e', x: 50, y: 36, rx: 46, ry: 8.2, f: '#888888' }, worn) > PALE_MAX * 3);
  assert.ok(paleGap(gray('M20 38 H80 V44 H20 Z', 0.6), bare) > PALE_MAX * 2);
});

/** ヘッドホンの紙（バンド・パッド・クッション・カバー）の、[バンドが クッションの 見えている所に 下りる面積, バンドが カバーに 重なる面積, クッションの 見えている幅]（帽子の座標。左右の 片方ぶん） */
const phoneJoint = ([band, , cushion, cover]) => {
  const R = 8;
  const size = 100 * R;
  const [b, u, v] = [band, cushion, cover].map((s) => raster([s], undefined, R));
  let [soft, hard, wide] = [0, 0, 0];
  for (let y = 0; y < size; y++) {
    let run = 0;
    for (let x = 50 * R; x < size; x++) {
      const q = y * size + x;
      if (b[q] && v[q]) hard++;
      else if (b[q] && u[q]) soft++;
      if (u[q] && !v[q]) run++;
    }
    wide = Math.max(wide, run);
  }
  return [soft / R ** 2, hard / R ** 2, wide / R];
};
test('F175｜帽㉗ヘッドホンの バンドは 外側の カバーに つながる（内側の クッションの上に 下りない。髪のある頭・髪の無い頭）。クッションは カバーの内側に 見える', () => {
  const h = hat(11, '#888888');
  for (const list of [h.front, h.bareFront, h.lowFront]) {
    const [soft, hard, wide] = phoneJoint(list);
    assert.ok(soft < 0.3 && hard > 12 && wide > 2.5, `クッションの上 ${soft}・カバーの上 ${hard}・クッションの幅 ${wide}`);
  }
  // 検査が効いている: カバーだけを 外へ はなした形（バンドは クッションの上に 下りる）
  const [soft, hard] = phoneJoint([gray(symOf('M50 14.4 C58.35 14.4 66.54 17.27 72.3 23.51 C78.91 30.57 81.21 40.59 81 50 L78.6 50 C78.78 41.16 76.73 31.76 70.55 25.14 C65.6 19.8 57.6 18.2 50 18.2'), 0.4), null, gray('M75.6 53 C75.6 47.6 77.4 45 79.8 45 H83.2 V61 H79.8 C77.4 61 75.6 58.4 75.6 53 Z'), gray('M81 43.4 C86.6 43.4 89.2 47.6 89.2 53 C89.2 58.4 86.6 62.6 81 62.6 Z')]);
  assert.ok(soft > 3 && hard < 12, `反例 ${soft}・${hard}`);
});

// ---- 帽子・髪かざり 4 回目（帽㉘・帽㉙。再点検 4 回目の 低 2 件）。反例は、直す前の形を ここで 組み直した物 ----
const KNOT_RES = 20;
const KNOT_SIZE = 100 * KNOT_RES;
/** かぶり物の座標のまま 塗る（頭への 置き方は 見ない） */
const flatMask = (shapes) => raster(shapes, undefined, KNOT_RES);
/** 塗った所の まん中と、右・下のはし（画素） */
const spanOf = (mask) => {
  let [sx, sy, n, right, low] = [0, 0, 0, 0, 0];
  for (let p = 0; p < mask.length; p++) if (mask[p]) {
    const [x, y] = [p % KNOT_SIZE, Math.floor(p / KNOT_SIZE)];
    [sx, sy, n, right, low] = [sx + x, sy + y, n + 1, Math.max(right, x), Math.max(low, y)];
  }
  return { x: sx / n, y: sy / n, right, low };
};
/**
 * リボンの 結び目の ふちの すぐ外の 輪（ふちから RIBBON.ring だけ 外）で、紙と 紙に はさまれた 細い すき間の、いちばん広い 角度（度）。
 *   輪と たれの間に 細い すき間が あくと、下の髪が 点・すじで のぞく。THIN より 広い あき（輪と 輪の間の V）と、たれと たれの間（結び目から たれへの向き ± BETWEEN）は、リボンの形なので 見ない
 */
const RIBBON = { ring: [0.4, 0.9, 1.4, 1.9, 2.4, 2.9], thin: 25, between: 40 };
const ribbonSlit = ([tails, loops, , knot]) => {
  const all = flatMask([tails, loops, knot]);
  const dot = spanOf(flatMask([knot]));
  const tail = spanOf(flatMask([tails]));
  const down = (Math.atan2(tail.y - dot.y, tail.x - dot.x) * 180) / Math.PI;
  let worst = 0;
  for (const out of RIBBON.ring) {
    const [rx, ry] = [dot.right - dot.x + out * KNOT_RES, dot.low - dot.y + out * KNOT_RES];
    const hit = Array.from({ length: 360 }, (_, a) => all[Math.round(dot.y + ry * Math.sin((a * Math.PI) / 180)) * KNOT_SIZE + Math.round(dot.x + rx * Math.cos((a * Math.PI) / 180))]);
    for (let a = 0; a < 360; a++) if (!hit[a] && hit[(a + 359) % 360]) {
      let n = 0;
      while (n < 360 && !hit[(a + n) % 360]) n++;
      const off = Math.abs(((a + n / 2 - down + 540) % 360) - 180);
      if (n < RIBBON.thin && off > RIBBON.between) worst = Math.max(worst, n);
    }
  }
  return worst;
};
test('F179｜帽㉘リボンの 輪と たれの間に、細い すき間が あかない（たれの 上の辺は 輪の下へ もぐる。あくと、結び目の横に 下の髪が 点・すじで のぞく）', () => {
  assert.equal(ribbonSlit(hat(8, '#888888').front), 0);
});

test('F179｜検査が効いている 帽㉘: たれの 上の辺を 結び目から まっすぐ 出した形（直す前）は、輪との間に 細い すき間が あく', () => {
  const [tails, ...rest] = hat(8, '#888888').front;
  // たれの はじめの角（輪の下へ もぐる所）を 抜くと、直す前の たれ
  const old = { ...tails, d: tails.d.replace(/(M[-\d. ]+)L[-\d. ]+(?=L)/g, '$1') };
  assert.notEqual(old.d, tails.d);
  assert.ok(ribbonSlit([old, ...rest]) >= 4, `${ribbonSlit([old, ...rest])}`);
});

/**
 * ヘアバンドの 結び目の 上・下に、帯が のぞく 面積（かぶり物の座標の平方）。結び目の 左右のはしから KNOT_INSET だけ 内の列で 測る（結び目の横へ 続く帯は 数えない）。
 * 結び目の耳の紙に かくれる所は 数えない
 */
const KNOT_INSET = 0.8;
const bandPeek = ([band, ears, , knot], now = knot) => {
  const [b, e, k] = [flatMask([band]), flatMask([ears]), flatMask([now])];
  let [left, right] = [KNOT_SIZE, 0];
  for (let p = 0; p < k.length; p++) if (k[p]) [left, right] = [Math.min(left, p % KNOT_SIZE), Math.max(right, p % KNOT_SIZE)];
  let n = 0;
  for (let x = left + KNOT_INSET * KNOT_RES; x <= right - KNOT_INSET * KNOT_RES; x++) for (let y = 0; y < KNOT_SIZE; y++) {
    const p = y * KNOT_SIZE + x;
    if (b[p] && !e[p] && !k[p]) n++;
  }
  return n / KNOT_RES ** 2;
};
const BAND_PEEK_MAX = 0.02;
test('F168｜帽㉙ヘアバンドの 結び目は 帯を ぐるっと 巻く（結び目の 上・下に 帯が のぞかない。のぞくと、結び目に 明るい ふち取りが あるように見える。髪の上・髪の無い頭）', () => {
  const { front: onHair, bareFront, lowFront } = hat(19, '#888888');
  for (const [name, shapes] of [['髪の上', onHair], ['髪の無い頭', bareFront], ['低い ツーブロック', lowFront]]) assert.ok(bandPeek(shapes) <= BAND_PEEK_MAX, `${name}: ${bandPeek(shapes).toFixed(3)}`);
});

test('F168｜検査が効いている 帽㉙: 上下の辺が 帯の幅より 内の 結び目（直す前）は、角の所に 帯が のぞく', () => {
  const shapes = hat(19, '#888888').front;
  const old = { ...shapes.at(-1), d: 'M46.8 21.6 Q50 20.4 53.2 21.6 Q54.2 24.4 53.2 27.2 Q50 28.4 46.8 27.2 Q45.8 24.4 46.8 21.6 Z' };
  assert.ok(bandPeek(shapes, old) > BAND_PEEK_MAX * 5, `${bandPeek(shapes, old)}`);
});
