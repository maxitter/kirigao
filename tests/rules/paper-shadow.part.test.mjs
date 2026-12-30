// 役割: 「形の決まり」の契約テスト。紙の影の付き方。12 種類のパーツの全部の番号を、1 つずつ標準の顔に付けて測る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/paper-shadow.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { liftOf, shadowLayers, shadowShape } from '../../src/core/paper.ts';
import { every } from './lib/face-paint.mjs';

// ⑫大きく ふくらむ髪（アフロ）: つるんとした 1枚の かたまり（卵形）にしない
/** translate / scale だけの変換を、点に当てる（右に書いた物から順に） */
const applyT = (t, pt) => [...t.matchAll(/(translate|scale)\(([^)]+)\)/g)].reverse().reduce(([x, y], [, op, args]) => {
  const [a, b = a] = args.trim().split(/[ ,]+/).map(Number);
  return op === 'translate' ? [x + a, y + b] : [x * a, y * b];
}, pt);
const PALE_MAX = 0.1;

/** 影を見る パーツ（番号を 1 つずつ 替えて、出てくる紙の全部を見る） */
const SHADOW_PARTS = ['shape', 'front', 'back', 'hat', 'wear', 'beard', 'glasses', 'earring', 'eye', 'brow', 'nose', 'mouth'];

/**
 * いちばん濃い影の層で、濃い帯（影の線の 内側の半分。塗りと重なって 二重に濃い）が、紙のふちから 何単位 はなれるか（図形の座標）。
 *   影に 線が無ければ 塗りだけ＝帯は無い（0）。make は 影の形の作り方（反例では 直す前の作り方を渡す）
 */
const darkGap = (s, g, make = shadowShape) => {
  const l = shadowLayers(liftOf(s, g.lift), true).at(-1);
  const cast = make(s, l);
  if (!cast.f || !cast.s) return 0;
  const [o, ex, ey] = [[0, 0], [1, 0], [0, 1]].map((pt) => applyT(g.t ?? '', pt));
  const paper = s.s ? (s.w ?? 1) : 0;
  return Math.hypot(l.dx / (ex[0] - o[0]), l.dy / (ey[1] - o[1])) - (paper + (cast.w - paper) / 2);
};

const looseShadows = (make) => {
  const bad = new Set();
  let seen = 0;
  for (const part of SHADOW_PARTS) for (const kind of every(part)) for (const g of faceArt({ ...BASE, front: 8, [part]: kind }).groups) {
    for (const s of g.shapes) if (s.f && liftOf(s, g.lift) > 0) {
      seen++;
      const gap = darkGap(s, g, make);
      if (gap > PALE_MAX) bad.add(`${part} ${kind} の ${g.key}: ${gap.toFixed(2)}`);
    }
  }
  return [[...bad], seen];
};

test('影①どの紙でも、いちばん濃い影は 紙のふちに付く（濃い細い線が ふちから はなれて、あごの線・耳の線が 二重に見えない。12 種類のパーツの全部の番号）［F351］', () => {
  const [bad, seen] = looseShadows();
  assert.deepEqual(bad, []);
  assert.ok(seen > 3000, `見た紙 ${seen}`);
  assert.equal(shadowLayers(2, true).at(-1).grow, 0);
});

test('検査が効いている 影①: 直す前の作り方（いちばん濃い層も 太らせて、どの紙にも 影の線を付ける）では、頭・耳・首・胴 の 線の無い紙で 濃い線が はなれる［F351］', () => {
  const old = (s, l) => { const w = (s.s ? (s.w ?? 1) : 0) + 0.08 * (l.dy / 0.36); return { ...s, f: s.f ? '#000' : undefined, s: w > 0 ? '#000' : undefined, w }; };
  const [bad] = looseShadows(old);
  for (const key of ['head', 'ears', 'neck', 'torso']) assert.ok(bad.some((b) => b.includes(` の ${key}:`)), key);
});
