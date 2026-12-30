// 役割: 「形の決まり」の契約テスト。服の線・柄・影の線の見え方。服 1 種 × 服の色の全部で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-lines.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { shoulders } from '../../src/core/base.ts';
import { CLOTH, CLOTH_NAMES } from '../../src/core/palette.ts';
import { wear, WEAR_NAMES } from '../../src/core/wear.ts';
import { colorGap, lumaOf, RES } from './lib/face-paint.mjs';
import { JACKETS, MARKS, RIMMED, SEAMED } from './lib/face-tags.mjs';
import { CHEST, CHEST_SIZE, cutPaper, DARKER, layered, STAND_OUT } from './lib/face-wear.mjs';

/** 服の紙（下から: 肩の紙・中に着る物・柄・えり）を 1枚ずつ塗り、見えている所の すぐ外で いちばん多い色（地）との 遠さを出す */
const standOut = (papers) => {
  const top = new Int16Array(CHEST_SIZE * CHEST_SIZE).fill(-1);
  papers.forEach((sh, i) => raster([sh], undefined, RES, CHEST).forEach((v, p) => { if (v) top[p] = i; }));
  const colorOf = (i) => papers[i].f ?? papers[i].s;
  return papers.map((_, i) => {
    const around = new Map();
    for (let p = CHEST_SIZE; p < top.length - CHEST_SIZE; p++) {
      if (top[p] !== i) continue;
      for (const q of [p - 1, p + 1, p - CHEST_SIZE, p + CHEST_SIZE]) if (top[q] >= 0 && top[q] !== i) around.set(colorOf(top[q]), (around.get(colorOf(top[q])) ?? 0) + 1);
    }
    const ground = [...around].sort((a, b) => b[1] - a[1])[0]?.[0];
    return ground ? colorGap(colorOf(i), ground) : 0;
  });
};

test('服①服の 線・柄・ネクタイ・ボタンは、服の色 16色の どれでも、地と はっきり違う色で見える（白・黄色・ミントなどの 明るい服で 消えない）［F318］', () => {
  const bad = [];
  for (const [kind, count] of Object.entries(MARKS)) {
    CLOTH.forEach((c, i) => {
      const w = wear(Number(kind), c, 0);
      const seen = standOut([{ k: 'p', d: shoulders(w.neckline, w.drop), f: w.body }, ...w.on, ...w.under, ...w.front]).slice(1).filter((gap) => gap >= STAND_OUT).length;
      if (seen < count) bad.push(`${WEAR_NAMES[kind]} × ${CLOTH_NAMES[i]}: 地から浮いて見える紙が ${seen} 枚（${count} 枚のはず）`);
    });
  }
  // マフラー（大きな面）は、下のコートと 見分けられる
  CLOTH.forEach((c, i) => { if (colorGap(c, wear(17, c, 0).body) < 60) bad.push(`マフラー × ${CLOTH_NAMES[i]}: コートの色と 近い`); });
  assert.deepEqual(bad, []);
});

test('検査が効いている 服①: 白い服に 白い しま は 数えない・紺の しま は 数える［F318］', () => {
  const cloth = { k: 'p', d: 'M20 70 H80 V130 H20 Z', f: '#EFE6D2' };
  const stripe = (s) => ({ k: 'p', d: 'M10 90 H90 M10 100 H90', s, w: 2.3 });
  assert.ok(standOut([cloth, stripe('#F4EDDD')])[1] < STAND_OUT);
  assert.ok(standOut([cloth, stripe('#4A566F')])[1] >= STAND_OUT);
});

const rimFaults = (w, [from, to]) => {
  const { list, at, color } = layered(w);
  const firstFront = list.length - w.front.length;
  let [n, bad] = [0, 0];
  for (let y = from; y <= to; y += 1) for (const side of [-1, 1]) {
    let x = 50 + side * 0.2;
    while (Math.abs(x - 50) < 14 && at(x, y + w.drop) < firstFront) x += side / RES;
    // ふちの色と、そこから 2.5 外（えりの地）の色
    const [edge, ground] = [color(at(x, y + w.drop)), color(at(x + side * 2.5, y + w.drop))];
    n++;
    if (!edge || !ground || lumaOf(edge) > lumaOf(ground) - DARKER) bad++;
  }
  return bad / n;
};

/** パーカーの 輪の 内のふち: まん中から 左右へ たどって、首の つぎに 出る紙が、その外の 輪より 暗い 内がわ（on。肩の紙に 刷った 面）か（高さ 81 〜 92。肩から 胸へ たれる 輪なので、ふちの影は えりに重ねた線でなく、首と 輪の間に見える 面） */
const hoodRimFaults = (w) => {
  const { list, at, color } = layered(w);
  const [inside, ring] = [list.indexOf(w.on[0]), list.length - w.front.length + 1];
  let [n, bad] = [0, 0];
  for (let y = 81; y <= 92; y += 1) for (const side of [-1, 1]) {
    const seen = [];
    for (let x = 50; Math.abs(x - 50) < 18; x += side / RES) { const k = at(x, y + w.drop); if (k >= 0 && seen.at(-1) !== k) seen.push(k); }
    n++;
    if (seen[0] !== inside || seen[1] !== ring || lumaOf(color(inside)) > lumaOf(color(ring)) - DARKER) bad++;
  }
  return bad / n;
};

test('服⑦影の線は、どの色の服でも 地より暗い（前の重なり・合わせ目が、明るい テープに見えない）。えりの内のふちには、左右とも 影が見える（服の色の全部）［F319］', () => {
  const bad = [];
  CLOTH.forEach((c, i) => {
    for (const kind of JACKETS) if (lumaOf(wear(kind, c, 0).front[0].s) > lumaOf(c) - DARKER) bad.push(`${WEAR_NAMES[kind]} × ${CLOTH_NAMES[i]}: 前の線が 地より暗くない`);
    for (const kind of SEAMED) if (lumaOf(wear(kind, c, 0).on[0].s) > lumaOf(c) - DARKER) bad.push(`${WEAR_NAMES[kind]} × ${CLOTH_NAMES[i]}: 合わせ目が 地より暗くない`);
    for (const [kind, rows] of Object.entries(RIMMED)) {
      const share = rimFaults(wear(Number(kind), c, 0), rows);
      if (share > 0.1) bad.push(`${WEAR_NAMES[kind]} × ${CLOTH_NAMES[i]}: えりの内のふちの ${share} に 影が無い`);
    }
    const hood = hoodRimFaults(wear(5, c, 0));
    if (hood) bad.push(`${WEAR_NAMES[5]} × ${CLOTH_NAMES[i]}: 輪の内のふちの ${hood} に 暗い 内がわが無い`);
  });
  assert.deepEqual(bad, []);
});

test('検査が効いている 服⑦: 内のふちに影の紙の無い えりは 出る［F319］', () => {
  const lapels = [cutPaper('M60 75.1 L66.6 79.8 L65 90.6 L50.2 99.8 L50.2 97.8 Z', '#dddddd'), cutPaper('M40 75.1 L33.4 79.8 L35 90.6 L49.8 99.8 L49.8 97.8 Z', '#dddddd')];
  assert.equal(rimFaults({ body: '#eeeeee', neckline: 'deep', drop: 0, under: [], on: [], front: lapels }, [80, 92]), 1);
  // 内がわの紙が 輪と 同じ明るさの パーカー
  const w = wear(5, '#3b5b8c', 0);
  assert.equal(hoodRimFaults({ ...w, on: [{ ...w.on[0], f: w.front[1].f }] }), 1);
});

/** えりの紙のうち 柄の見える割合と、帯の交わる所の割合 */
const checkShare = (w) => {
  const { list, top } = layered(w);
  const flaps = w.front.filter((sh) => sh.s && sh.lift);
  const [bands, cross] = [w.front.filter((sh) => !flaps.includes(sh)), w.front.find((sh) => !flaps.includes(sh) && !sh.rule)];
  const mask = raster(flaps, undefined, RES, CHEST);
  const count = (set) => top.reduce((s, v, p) => s + (mask[p] && set.includes(list[v]) ? 1 : 0), 0) / mask.reduce((s, v) => s + v, 0);
  return [count(bands), cross ? count([cross]) : 0];
};

test('服⑫チェックシャツの えりも チェック（帯が 交わって見える。無地・1本線に見えない）［F332］', () => {
  const [bands, cross] = checkShare(wear(21, '#3b5b8c', 0));
  assert.ok(bands > 0.4 && bands < 0.8, `柄の割合 ${bands}`);
  assert.ok(cross > 0.06, `交わりの割合 ${cross}`);
});

test('検査が効いている 服⑫: 帯が 1本だけの えりは 出る［F332］', () => {
  const w = wear(21, '#3b5b8c', 0);
  const flaps = w.front.filter((sh) => sh.s && sh.lift);
  const one = { ...w, front: [...flaps, { ...cutPaper('M62.83 77.91 L61.26 76.63 L54.36 88.8 L55.98 90 Z', '#aabbcc'), rule: 'evenodd' }] };
  const [bands, cross] = checkShare(one);
  assert.ok(bands < 0.3 && cross === 0);
});

/** 前立て（x 48.5 〜 51.5・ボタンの 横）で、いちばん多い色の割合。柄が通っていれば 1 にならない */
const plainShare = (w) => {
  const { at, color } = layered(w);
  const count = new Map();
  let n = 0;
  for (let y = 92; y < 128; y += 1 / RES) for (const x of [48.6, 51.2]) { const c = color(at(x, y)); count.set(c, (count.get(c) ?? 0) + 1); n++; }
  return Math.max(...count.values()) / n;
};

test('服⑲チェックシャツの 前立てにも 柄が通る（まん中だけ 無地の帯にならない。服の色の全部）［F332］', () => {
  CLOTH.forEach((c, i) => { const share = plainShare(wear(21, c, 0)); assert.ok(share < 0.75, `${CLOTH_NAMES[i]}: 同じ色が ${share}`); });
});

test('検査が効いている 服⑲: 無地の帯を のせた前立ては 出る［F332］', () => {
  const w = wear(21, '#3b5b8c', 0);
  assert.equal(plainShare({ ...w, on: [...w.on, cutPaper('M48.1 84 H51.9 V130 H48.1 Z', '#445566')] }), 1);
});
