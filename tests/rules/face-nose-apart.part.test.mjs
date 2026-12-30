// 役割: 「形の決まり」の契約テスト。鼻どうしの見分け。同じカテゴリの中の比べなので、鼻を足したときに、いまある全部の鼻と自動で比べる。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-nose-apart.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEAD_SX, HEAD_SY } from '../../src/core/base.ts';
import { nose as noseOf, NOSE_NAMES } from '../../src/core/features.ts';
import { colorsOf, every, P_RES, P_SIZE } from './lib/face-paint.mjs';

// 鼻は 何で 見分けるか: 作り（粒・片側の線・左右の線）／はば／高さ／鼻先の 玉の はば／玉が 小鼻より 下へ 出る 深さ／鼻すじの 曲がり／鼻すじの 傾き。
//   どの 2 種も、このうち 2 つ以上が はっきり ちがう ＋ 96px の 絵の こさが ちがう。直した まるい だけでなく、全部の組に 当てる
const NOSE_NEAR = 0.32; // 96px の 絵の ちがい（0 = 同じ・1 = 重ならない）。「見分けが つかない」と 指摘された 組（直す前の まるい × にっこり）0.28 と、指摘の無い組で いちばん 似た組（かぎ × すじ）0.35 の まん中

/** はっきり ちがう（はば・高さ・玉の はばは 比。ほかは 画面の 単位の 差） */
const NOSE_STEP = { wide: 1.1, tall: 1.1, ball: 1.3, drop: 0.6, bow: 0.1, lean: 0.4 };
const noseInk = (shapes) => colorsOf(shapes).map((c) => (c === null ? 0 : 1));

/** 96px の 絵の 1 画素（52 の 範囲を 96px に 写す。部品の座標の 画素で [よこ, たて]） */
const NOSE_PX = [HEAD_SX, HEAD_SY].map((k) => (52 / 96 / k) * P_RES);

/** 96px で 見える こさ: 1.5 画素の 四角で ならす（画素の ます目が どこに 来ても 同じ値） */
const noseSoft = (on) => {
  const n = P_SIZE + 1, sum = new Float64Array(n * n);
  for (let y = 0; y < P_SIZE; y++) for (let x = 0; x < P_SIZE; x++) sum[(y + 1) * n + x + 1] = on[y * P_SIZE + x] + sum[y * n + x + 1] + sum[(y + 1) * n + x] - sum[y * n + x];
  const [w, h] = NOSE_PX.map((v) => Math.round(v * 1.5));
  const at = (x, y) => sum[Math.max(0, Math.min(P_SIZE, y)) * n + Math.max(0, Math.min(P_SIZE, x))];
  return Float64Array.from(on, (_, q) => { const [x, y] = [(q % P_SIZE) - (w >> 1), Math.floor(q / P_SIZE) - (h >> 1)]; return (at(x + w, y + h) - at(x, y + h) - at(x + w, y) + at(x, y)) / (w * h); });
};

/** 96px の 絵の ちがい: 1 − 重なった こさ ÷ 合わせた こさ。半画素まで ずらして、いちばん よく 重なる 所で 測る */
const noseApart = (a, b) => {
  const [p, q] = [a, b].map((shapes) => noseSoft(noseInk(shapes)));
  const [sx, sy] = NOSE_PX.map((v) => 2 * Math.round(v / 4));
  let best = 1;
  for (let dy = -sy; dy <= sy; dy += 2) for (let dx = -sx; dx <= sx; dx += 2) {
    let [and, or] = [0, 0];
    for (let y = P_SIZE / 4; y < (P_SIZE * 3) / 4; y += 2) for (let x = P_SIZE / 4; x < (P_SIZE * 3) / 4; x += 2) { const [i, j] = [p[y * P_SIZE + x], q[(y + dy) * P_SIZE + x + dx]]; and += Math.min(i, j); or += Math.max(i, j); }
    if (or) best = Math.min(best, 1 - and / or);
  }
  return best;
};

/** 鼻の 形の 寸法（画面の 単位）。ball = 鼻先の 玉の はば（下のふちの くびれから くびれまで。くびれが 無ければ 0）・drop = 玉が 小鼻の 下のふちより 下へ 出る 深さ・bow = 鼻すじの 左の線が 外へ ふくらむ深さ・lean = 鼻すじの 左の線が 上から まん中までに 外へ 開く はば */
const noseShape = (shapes) => {
  const on = noseInk(shapes);
  const rows = Array.from({ length: P_SIZE }, (_, y) => { const out = []; for (let x = 0; x < P_SIZE; x++) if (on[y * P_SIZE + x]) { if (x && on[y * P_SIZE + x - 1]) out.at(-1)[1] = x + 1; else out.push([x, x + 1]); } return out; });
  const ys = rows.flatMap((r, y) => (r.length ? [y] : []));
  const [y0, y1] = [ys[0], ys.at(-1)];
  const [x0, x1] = [Math.min(...ys.map((y) => rows[y][0][0])), Math.max(...ys.map((y) => rows[y].at(-1)[1]))];
  const row = (k) => rows[y0 + Math.round((y1 - y0) * k)];
  const left = (k) => row(k)?.[0]?.[0] ?? x0;
  // 右半分の 下のふち: 下から 糸を 巻いた形との 差が いちばん 大きい所 ＝ 玉と 小鼻の 間の くびれ
  const low = [];
  for (let x = (x0 + x1) >> 1; x < x1; x++) for (let y = y1; y >= y0; y--) if (on[y * P_SIZE + x]) { low.push([x, y]); break; }
  const hull = [];
  for (const p of low) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hull.pop(); else break; } hull.push(p); }
  let [deep, at] = [0, 0];
  for (const [x, y] of low) { const k = hull.findIndex((h) => h[0] >= x); if (k < 1) continue; const [a, b] = [hull[k - 1], hull[k]]; const gap = a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]) - y; if (gap > deep) [deep, at] = [gap, x]; }
  const waisted = deep / P_RES >= 0.15;
  const wing = low.filter(([x]) => x > at).map(([, y]) => y);
  const [U, V] = [HEAD_SX / P_RES, HEAD_SY / P_RES];
  const chord = [0.2, 0.3, 0.4, 0.5].map((k) => left(0.1) + ((left(0.64) - left(0.1)) * (k - 0.1)) / 0.54 - left(k));
  return {
    make: (y1 - y0) / P_RES < 2.5 ? '粒' : row(0.2).length > 1 ? '左右の線' : '片側の線',
    wide: (x1 - x0) * U, tall: (y1 - y0 + 1) * V,
    ball: waisted ? (2 * at - x0 - x1) * U : 0,
    drop: waisted ? (y1 - Math.max(...wing)) * V : 0,
    bow: chord.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)) * U,
    lean: (left(0.1) - left(0.5)) * U,
  };
};

/** はっきり ちがう所の 名前 */
const noseDiffers = (a, b) => {
  const [p, q] = [a, b].map(noseShape);
  const ratio = (k) => { const [lo, hi] = [p[k], q[k]].sort((m, n) => m - n); return hi > 0 && (lo === 0 || hi / lo >= NOSE_STEP[k]); };
  return [p.make !== q.make && '作り', ratio('wide') && 'はば', ratio('tall') && '高さ', ratio('ball') && '鼻先の玉', ...[['drop', '玉の深さ'], ['bow', '鼻すじの曲がり'], ['lean', '鼻すじの傾き']].map(([k, name]) => Math.abs(p[k] - q[k]) >= NOSE_STEP[k] && name)].filter(Boolean);
};

test('顔㉞鼻は、どの 2 種も 見分けられる（作り・はば・高さ・鼻先の玉の はばと 深さ・鼻すじの 曲がりと 傾き のうち 2 つ以上が はっきり ちがう・96px の 絵の こさも ちがう）。全部の組［F265］', () => {
  const kinds = every('nose').slice(1); // なし は 何も 描かない
  assert.equal(noseOf(0, '#C98').length, 0);
  let pairs = 0;
  for (const a of kinds) for (const b of kinds) {
    if (b <= a) continue;
    pairs++;
    const [p, q] = [noseOf(a, '#C98'), noseOf(b, '#C98')];
    const [differs, apart] = [noseDiffers(p, q), noseApart(p, q)];
    const name = `鼻 ${a} ${NOSE_NAMES[a]} × ${b} ${NOSE_NAMES[b]}`;
    assert.ok(differs.length >= 2, `${name}: ちがう所 ${differs.join('・') || 'なし'}`);
    assert.ok(apart >= NOSE_NEAR, `${name}: 96px の ちがい ${apart.toFixed(3)}`);
  }
  assert.equal(pairs, (kinds.length * (kinds.length - 1)) / 2);
});
const NOSE_OLD_ROUND = 'M-0.8 -2 C-0.9 -1.15 -2.32 -0.5 -2.38 0.42 C-2.41 0.95 -2.05 1.16 -1.66 1.08 C-1.3 1.6 -0.7 1.78 0 1.78 C0.7 1.78 1.3 1.6 1.66 1.08 C2.05 1.16 2.41 0.95 2.38 0.42 C2.32 -0.5 0.9 -1.15 0.8 -2 C0.85 -0.82 1.96 -0.33 2.03 0.42 C2.05 0.74 1.78 0.85 1.44 0.72 C1.15 1.26 0.6 1.42 0 1.42 C-0.6 1.42 -1.15 1.26 -1.44 0.72 C-1.78 0.85 -2.05 0.74 -2.03 0.42 C-1.96 -0.33 -0.85 -0.82 -0.8 -2 Z';
const NOSE_OLD_SMILE = 'M-0.62 -2.1 C-0.8 -0.95 -2.48 -0.8 -2.45 0.28 C-2.42 1.1 -1.5 1.18 -1 1.12 Q0 1.82 1 1.12 C1.5 1.18 2.42 1.1 2.45 0.28 C2.48 -0.8 0.8 -0.95 0.62 -2.1 C0.68 -0.7 2.08 -0.58 2.05 0.28 C2.02 0.78 1.32 0.78 0.88 0.72 Q0 1.4 -0.88 0.72 C-1.32 0.78 -2.02 0.78 -2.05 0.28 C-2.08 -0.58 -0.68 -0.7 -0.62 -2.1 Z';
const oldNose = (d) => [{ k: 'p', d, f: '#C98', s: '#C98', w: 0.04 }];

test('検査が効いている 顔㉞: 直す前の まるい × にっこり（どちらも 数のまま）は、ちがう所も 96px の ちがいも 足りない［F265］', () => {
  const [p, q] = [NOSE_OLD_ROUND, NOSE_OLD_SMILE].map(oldNose);
  assert.deepEqual(noseDiffers(p, q), ['鼻先の玉']);
  assert.ok(noseApart(p, q) < NOSE_NEAR * 0.95, `${noseApart(p, q).toFixed(3)}`);
});
