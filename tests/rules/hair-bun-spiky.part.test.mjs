// 役割: 頭の上の玉とつんつん・姫カットの切り口と見分け
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-bun-spiky.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES, back as BACK11_of } from '../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAIRS as BACK11_HAIRS, hairDeep as BACK11_deep } from '../../src/core/palette.ts';
import { RES, SIZE, every, flipX, isHair } from './lib/hairBase.mjs';
import { BACK11_hairOf } from './lib/hairBun.mjs';
import { lumaOf } from './lib/hairSeat.mjs';

/** 姫カット（23）の 切り口の 高さ（枠の座標。つなぎの紙の 水平の 切り口から 読む） */
const BACK11_cutOf = (art) => {
  const hit = BACK11_hairOf(art, 'hairFrontFree').shapes.map((s) => /L77\.6 ([\d.]+) L71\.7 \1/.exec(s.d ?? '')).find(Boolean);
  assert.ok(hit, '切り口の ある 板');
  return 1.166 * Number(hit[1]) - 12.4;
};
/** 画素ごとの、いちばん上の 紙の 色（影は 入れない） */
const BACK11_colors = (art) => {
  const out = new Array(SIZE * SIZE);
  for (const g of art.groups) {
    const mask = g.mask && raster([g.mask], g.t, RES);
    for (const s of g.shapes) if (s.f) raster([s], g.t, RES).forEach((v, q) => { if (v && (!mask || mask[q])) out[q] = s.f; });
  }
  return out;
};
/** 切り口の 上と 下の 明るさの 差（上の 明るさを 1 とした 割合。右の 横の髪の はばの 中） */
const BACK11_tone = (art) => {
  const [cut, colors] = [BACK11_cutOf(art), BACK11_colors(art)];
  const mean = (from, to) => {
    let [n, sum] = [0, 0];
    for (let y = Math.ceil(from * RES); y < to * RES; y++) for (let x = 72 * RES; x < 76.5 * RES; x++) { n++; sum += lumaOf(colors[y * SIZE + x]); }
    return sum / n;
  };
  const above = mean(cut - 5, cut - 1.5);
  return (above - mean(cut + 1.5, cut + 6)) / above;
};
/** 外の線の 段: 切り口の すぐ上と すぐ下で、髪の いちばん右の はしの 差（枠の座標。＋ = 下が 内へ 入る） */
const BACK11_step = (art) => {
  const [cut, p] = [BACK11_cutOf(art), paint(art, RES)];
  const right = (y) => { let x = SIZE - 1; while (x > 0 && !isHair(p.keys[p.top[Math.round(y * RES) * SIZE + x]])) x--; return x / RES; };
  return right(cut - 1.5) - right(cut + 2);
};
/** 明るさの 差: 直す前 0.09（黒）〜0.16 → 今 0.23（黒）〜0.37 ／ 段: 直す前 0・-0.25 → 今 2.25。4 を こえると きのこに 見える */
const [BACK11_TONE, BACK11_STEP, BACK11_STEP_MOST] = [0.2, 1.5, 4];
/** 直す前の 姫カット: うしろ髪が 横の髪より 外を まっすぐ 下りる・色は ほかの 髪の 奥と 同じ */
const BACK11_oldPrincess = (over) => {
  const art = faceArt({ ...BASE, back: 23, ...over });
  const c = BACK11_HAIRS[over.hairColor ?? 0];
  const [{ f: deep }] = BACK11_of(7, c, BACK11_deep(over.hairColor ?? 0)).behind;
  const d = 'M50 16.5 C67 16.5 79.5 28 79.2 43 C79.2 58 81.4 80 80.4 101 L50 101 Z';
  const side = 'M77.2 33 C78.6 36.4 79.2 40 79.2 43 C79.2 51 79 59 77.8 66 L73.6 66.8 C74 60 73 50 71.4 44 Z';
  const swap = { hairBehind: [d, deep], hairOver: [side, c] };
  return { ...art, groups: art.groups.filter((g) => g.key !== 'hairBehindFlow').map((g) => (swap[g.key] ? { ...g, shapes: swap[g.key].slice(0, 1).map((path) => ({ k: 'p', d: `${path} ${flipX(path)}`, f: swap[g.key][1], s: swap[g.key][1], w: 1.2 })) } : g)) };
};
test('F74｜うしろ髪 71: 姫カットの 横の髪の 切り口で、うしろ髪が はっきり 暗い（髪の色の全部）・外の線が 内へ 1 段 入る（輪郭の全部 × 前髪 なし・ぱっつん・重めぱっつん）', () => {
  for (const hairColor of BACK11_HAIRS.keys()) {
    const tone = BACK11_tone(faceArt({ ...BASE, front: 29, back: 23, hairColor }));
    assert.ok(tone >= BACK11_TONE, `髪の色 ${hairColor}: ${tone.toFixed(3)}`);
  }
  for (const front of [0, 3, 29]) for (const shape of every('shape')) {
    const step = BACK11_step(faceArt({ ...BASE, front, back: 23, shape }));
    assert.ok(step >= BACK11_STEP && step <= BACK11_STEP_MOST, `前髪 ${front} × 輪郭 ${shape}: ${step}`);
  }
});

test('F74｜検査が効いている うしろ髪 71: 直す前の 姫カット（同じ 暗さの うしろ髪が 横の髪の 外を 下りる）は 出る', () => {
  for (const hairColor of BACK11_HAIRS.keys()) assert.ok(BACK11_tone(BACK11_oldPrincess({ front: 29, hairColor })) < BACK11_TONE * 0.95, `髪の色 ${hairColor}`);
  assert.ok(BACK11_step(BACK11_oldPrincess({ front: 29 })) < 0.5);
});

/** タイル（110px・範囲 -2 -9 104 104）で、髪の形（紙が ある・無い）が ちがう 画素。測った数（直す前 → 今）: × 重めぱっつん ロング 360 → 468・× ぱっつん ロング 580 → 688 */
const BACK11_tile = (over) => { const p = paint(faceArt({ ...BASE, ...over }), 110 / 104, { x: -2, y: -9, span: 104 }); return Array.from(p.top, (t) => t >= 0 && isHair(p.keys[t])); };
const BACK11_apart = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);
test('F74｜うしろ髪 72: 姫カットは、選ぶ タイルの 大きさ（110px）で、髪の形だけで ロングと 見分けられる（前髪が 同じでも）・ボブとも ちがう', () => {
  const own = BACK11_tile({ front: 29, back: 23 });
  for (const [front, back, want] of [[29, 7, 410], [3, 7, 630], [29, 3, 70]]) {
    const n = BACK11_apart(own, BACK11_tile({ front, back }));
    assert.ok(n >= want, `${FRONT_NAMES[front]} × ${BACK_NAMES[back]}: ${n}`);
  }
  // 反例: 直す前の 数は 360 と 580
  const old = BACK11_oldPrincess({ front: 29 });
  const p = paint(old, 110 / 104, { x: -2, y: -9, span: 104 });
  const was = Array.from(p.top, (t) => t >= 0 && isHair(p.keys[t]));
  assert.ok(BACK11_apart(was, BACK11_tile({ front: 29, back: 7 })) < 410 * 0.95 || BACK11_apart(was, BACK11_tile({ front: 3, back: 7 })) < 630 * 0.95);
});
