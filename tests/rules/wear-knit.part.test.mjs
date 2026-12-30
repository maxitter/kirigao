// 役割: 「形の決まり」の契約テスト。ニット・ゆかた・マフラー・タートルネックの形。服 1 種 × 標準の台で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-knit.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { CLOTH, CLOTH_NAMES } from '../../src/core/palette.ts';
import { wear } from '../../src/core/wear.ts';
import { lumaOf, RES, SIZE } from './lib/face-paint.mjs';
import { CHEST, CHEST_SIZE, cutPaper, DARKER, layered, strokeOf } from './lib/face-wear.mjs';

/** 柄の紙に 囲まれた 地の穴の数（面積 0.5 以上） */
const ringHoles = (papers) => {
  const mask = raster(papers, undefined, RES, CHEST);
  const seen = new Uint8Array(mask.length);
  let holes = 0;
  for (let s = 0; s < mask.length; s++) {
    if (mask[s] || seen[s]) continue;
    const queue = [s];
    seen[s] = 1;
    let [n, open] = [0, false];
    while (queue.length) {
      const q = queue.pop();
      n++;
      const x = q % CHEST_SIZE;
      if (x === 0 || x === CHEST_SIZE - 1 || q < CHEST_SIZE || q >= mask.length - CHEST_SIZE) open = true;
      for (const r of [x > 0 ? q - 1 : -1, x < CHEST_SIZE - 1 ? q + 1 : -1, q - CHEST_SIZE, q + CHEST_SIZE]) if (r >= 0 && r < mask.length && !mask[r] && !seen[r]) { seen[r] = 1; queue.push(r); }
    }
    if (!open && n / RES ** 2 >= 0.5) holes++;
  }
  return holes;
};

test('服⑨ニットの縄編みは、輪の つながり（くさり・ネックレス）に見えない: 柄に 囲まれた 地の穴が無い［F329］', () => {
  assert.equal(ringHoles(wear(16, '#3b5b8c', 0).on.slice(0, 2)), 0);
});

test('検査が効いている 服⑨: 2本の線が 交わる 輪の列は 穴として出る［F329］', () => {
  const waves = [1, -1].map((s) => `M${50 + 2 * s} 77 ` + Array.from({ length: 8 }, (_, i) => { const k = i % 2 ? -s : s; const y = 77 + 5.2 * i; return `C${50 + 2 * k} ${y + 2.6} ${50 - 2 * k} ${y + 2.6} ${50 - 2 * k} ${y + 5.2}`; }).join(' '));
  assert.ok(ringHoles([strokeOf(waves.join(' '), '#223344', 1.2)]) >= 6);
});

/** 線が 曲がる向きの 変わる回数（まっすぐに近い所は 数えない） */
const bends = (pts) => {
  let [last, n] = [0, 0];
  for (let i = 2; i < pts.length; i++) {
    const [[ax, ay], [bx, by], [cx, cy]] = [pts[i - 2], pts[i - 1], pts[i]];
    const [u, v] = [[bx - ax, by - ay], [cx - bx, cy - by]];
    const turn = (u[0] * v[1] - u[1] * v[0]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
    if (Math.abs(turn) < 0.002) continue;
    if (last && Math.sign(turn) !== last) n++;
    last = Math.sign(turn);
  }
  return n;
};

test('服⑩ゆかたの 上になる えりは、S の字に曲がらず 1つの曲線で わきへ向かう。重なる所には、えりより暗い線が見える（服の色の全部）［F330］', () => {
  const over = wear(15, '#3b5b8c', 0).front.at(-1);
  const inner = pathPoints(over.d, 24)[0].slice(0, 25);
  assert.equal(bends(inner), 0);
  // 下のはしは わきの近く（まん中 50 から 14 以上 左）。袖まで行かないことは 服⑯
  assert.ok(inner.at(-1)[0] < 36, `わきへ 向かっていない（${inner.at(-1)[0]}）`);
  CLOTH.forEach((c, i) => {
    const { at, color } = layered(wear(15, c, 0));
    // 重なる所（高さ 97）を、左から右へ: 下のえり → 暗い線 → 上のえり
    const row = Array.from({ length: 16 * RES }, (_, k) => color(at(42 + k / RES, 97)));
    const band = color(at(50, 97));
    assert.ok(row.some((v, k) => v && lumaOf(v) < lumaOf(band) - DARKER && row.slice(0, k).includes(band)), `${CLOTH_NAMES[i]}: 重なりに 線が無い`);
  });
});

test('検査が効いている 服⑩: 途中で 反対へ曲がる えりは 出る［F330］', () => {
  assert.ok(bends(pathPoints('M60 79.1 C58.8 84.4 55.4 89 49.6 94.4 C42.6 101 38 111 35.4 130', 24)[0]) >= 1);
});

/** 胴の はば（ユニフォームの 白い胴 19 〜 81）より外へ、紙が出ている面積（枠の下 y 100 〜 130） */
const sleeveSpill = (sh) => {
  const mask = raster([sh], undefined, RES, { x: 0, y: 100, span: 100 });
  let n = 0;
  for (let y = 0; y < 30 * RES; y++) for (let x = 0; x < SIZE; x++) if (mask[y * SIZE + x] && Math.abs((x + 0.5) / RES - 50) > 31) n++;
  return n / RES ** 2;
};

test('服⑯ゆかたの 上になる えりは、紙の下のはしまで 胴の はばの内を 下りる（袖の所まで行って、肩から掛けた 帯に見えない）［F330］', () => {
  for (const sh of wear(15, '#3b5b8c', 0).front) assert.equal(sleeveSpill(sh), 0);
});

test('検査が効いている 服⑯: 寝すぎた えりは 袖に かかる［F330］', () => {
  assert.ok(sleeveSpill(cutPaper('M60 79.1 C56.5 92 38 108 6 130 H13.4 C43.4 109.4 60.5 93.4 64.2 79.6 Z', '#aabbcc')) > 20);
});

/** ふさが、たれの はばを うめる割合（高さ y の行） */
const fringeShare = (fringe, y, [from, to]) => {
  const mask = raster([fringe], undefined, RES * 2, { x: 45, y: 90, span: 30 });
  const size = 30 * RES * 2;
  let [n, on] = [0, 0];
  for (let x = Math.round((from - 45) * RES * 2); x < (to - 45) * RES * 2; x++) { n++; on += mask[Math.round((y - 90) * RES * 2) * size + x]; }
  return on / n;
};

test('服⑪マフラーは 2枚の帯が 重なって見える（下の帯が 上の帯の下に 見える・色がちがう）。ふさは たれと同じ色で、たれの はばの 8割より多くを うめる［F331］', () => {
  CLOTH.forEach((c, i) => {
    const w = wear(17, c, 0);
    const { top, list } = layered(w);
    const area = (sh) => { const k = list.indexOf(sh); return top.reduce((s, v) => s + (v === k), 0) / RES ** 2; };
    const [under, fringe, tail, , over] = w.front;
    assert.ok(area(under) > 25, `${CLOTH_NAMES[i]}: 下の帯が ${area(under)} しか見えない`);
    assert.notEqual(under.f, over.f);
    assert.equal(fringe.f, tail.f);
    assert.ok(fringeShare(fringe, 109, [54.2, 65.6]) > 0.8, `ふさ ${fringeShare(fringe, 109, [54.2, 65.6])}`);
  });
});

test('検査が効いている 服⑪: 細い棒 5本の ふさは、はばの 半分も うめない［F331］', () => {
  assert.ok(fringeShare(strokeOf('M55.8 106 V110.6 M58 106 V110.6 M60.2 106 V110.6 M62.4 106 V110.6 M64.6 106 V110.6', '#223344', 1), 109, [54.8, 65.6]) < 0.6);
});

test('服⑬タートルネックの首は 体と同じ色（服の色の全部）［F320］', () => {
  CLOTH.forEach((c, i) => { const w = wear(6, c, 0); assert.equal(w.front[0].f, w.body, CLOTH_NAMES[i]); });
});
