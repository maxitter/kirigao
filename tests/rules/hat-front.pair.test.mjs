// 役割: 深くかぶる帽子の下の前髪（あき・細い帯・横のとび出し）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-front.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { RES, applyT, every } from './lib/hairBase.mjs';
import { SIDE_RES, splitHole } from './lib/hairHatSide.mjs';
import { hidesOf, untucked } from './lib/hairUntuck.mjs';

/** 深くかぶる帽子の すぐ下の、おでこの幅（枠の x 32〜68）の 前髪: [続いて見える割合, 高さの平均] */
const fringeStrip = (art) => {
  const p = paint(art, RES);
  const at = p.keys.indexOf('hat');
  const bangs = p.keys.map((k) => /^hairF/.test(k));
  let [cols, sum, all] = [0, 0, 0];
  for (let x = 32 * RES; x < 68 * RES; x++) {
    let y = p.size - 1;
    while (y > 0 && p.top[y * p.size + x] !== at) y--;
    let h = 0;
    while (bangs[p.top[(y + 1 + h) * p.size + x]]) h++;
    all++;
    if (h) [cols, sum] = [cols + 1, sum + h / RES];
  }
  return [cols / all, sum / Math.max(1, cols)];
};
/** 前髪が おでこの幅の STRIP_WIDE より広く続くなら、高さの平均は STRIP_MIN 以上 */
const STRIP_WIDE = 0.7;
const STRIP_MIN = 2;
const thinStrip = ([wide, tall]) => wide > STRIP_WIDE && tall < STRIP_MIN;
const DEEP_HATS = every('hat').filter((kind) => hat(kind, '#333333').hatY !== null);
test('F189｜帽⑥深くかぶる帽子の下に、前髪が 細い ぎざぎざの帯だけ 残らない（帽子の裏の ふち飾りに見えない）', () => {
  const bad = [];
  for (const kind of DEEP_HATS) for (const front of every('front').slice(1)) {
    const strip = fringeStrip(faceArt({ ...BASE, back: 0, hat: kind, front }));
    if (thinStrip(strip)) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）× ${FRONT_NAMES[front]}（front ${front}）: 幅 ${(strip[0] * 100).toFixed(0)}%・高さ ${strip[1].toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});
test('F189｜検査が効いている 帽⑥: 決まりが しまうと決めた組を、しまわずに描くと 細い帯が残る組がある', () => {
  assert.ok(DEEP_HATS.some((kind) => hidesOf(kind).some((front) => thinStrip(fringeStrip(untucked({ hat: kind, front }))))));
});

/** うしろ向きキャップの すそより上で、山の横（枠の x 80 より外）に のぞく 前髪の幅（枠の座標） */
const besideCap = (art) => {
  const p = paint(art, SIDE_RES);
  let most = 0;
  for (let y = 20 * SIDE_RES; y < 29.5 * SIDE_RES; y++) {
    let [l, r] = [0, 0];
    for (let x = 0; x < p.size; x++) {
      if (!/^hair/.test(p.keys[p.top[y * p.size + x]] ?? '')) continue;
      if (x < 20 * SIDE_RES) l++;
      else if (x >= 80 * SIDE_RES) r++;
    }
    most = Math.max(most, l, r);
  }
  return most / SIDE_RES;
};
test('F192｜帽⑦うしろ向きキャップの 山の横（すそより上）に、前髪が とび出さない', () => {
  const bad = every('front').map((front) => [front, besideCap(faceArt({ ...BASE, hat: 18, back: 0, front }))]).filter(([, w]) => w > 0.25);
  assert.deepEqual(bad, []);
});
test('F192｜検査が効いている 帽⑦: 決まりが しまうと決めた くるくるを、しまわずに描くと 山の横に とび出す', () => {
  assert.ok(hidesOf(18).includes(18) && besideCap(untucked({ hat: 18, front: 18 })) > 0.5);
});

/** うしろ向きキャップの あきの中に見えている、帽子でも 穴を うめる髪の紙でもない物の面積（枠の座標の平方）: { 層の名前: 面積 } */
const straysInHole = (whole) => {
  const art = splitHole(whole);
  const p = paint(art, RES);
  const g = art.groups.find((x) => x.key === 'hat');
  const loop = pathPoints(g.shapes[0].d)[1].map((pt) => applyT(g.t, pt));
  const [xs, ys] = [loop.map(([x]) => x), loop.map(([, y]) => y)];
  const seen = {};
  for (let y = Math.floor(Math.min(...ys) * RES); y < Math.max(...ys) * RES; y++) for (let x = Math.floor(Math.min(...xs) * RES); x < Math.max(...xs) * RES; x++) {
    const key = p.keys[p.top[y * p.size + x]] ?? 'なし';
    if (key !== 'hat' && key !== 'hairFilled') seen[key] = (seen[key] ?? 0) + 1 / (RES * RES);
  }
  return seen;
};
test('F157｜帽⑱うしろ向きキャップの あきの中は 1色（前髪のある頭では、髪の色の 1枚だけ。分け目の間の 肌・毛束の線・前髪の影が のぞかない。前髪の全部）', () => {
  const bad = [];
  for (const front of every('front')) {
    if (front === 0 || front === 1) continue;
    const art = faceArt({ ...BASE, hat: 18, front, back: 0 });
    // 髪の無い頭と同じ かぶり方（ソフトモヒカン）は、あきの中が 全部 肌＝1色
    if (art.groups.find((g) => g.key === 'hat').shapes[0].d === hat(18, '#888888').bareFront[0].d) continue;
    const seen = straysInHole(art);
    if (Object.keys(seen).length) bad.push(`${FRONT_NAMES[front]}（front ${front}）: ${JSON.stringify(seen)}`);
  }
  assert.deepEqual(bad, []);
  // 検査が効いている: うめる紙の無い絵（分け目の間の 肌と 前髪）・前髪の下に 敷いた絵（前髪の毛束が 手前に残る）
  const art = faceArt({ ...BASE, hat: 18, front: 8, back: 0 });
  const open = splitHole(art).groups.filter((g) => g.key !== 'hairFilled');
  assert.ok(straysInHole({ ...art, groups: open }).head > 2);
  const under = splitHole(art).groups.find((g) => g.key === 'hairFilled');
  const at = open.findIndex((g) => g.key === 'hairFront');
  // 前髪の紙は、このテストの中で作る（かぶり物の下では、前髪を 全部しまう組がある＝pattern/worn.ts の 決まり）
  const bangs = { ...open[at], mask: undefined, shapes: [{ k: 'p', d: 'M22 42 C22 20 34 16.5 50 16.5 C66 16.5 78 20 78 42 C70 42 57 40 50 30 C43 40 30 42 22 42 Z', f: '#333333' }] };
  const strays = straysInHole({ ...art, groups: [...open.slice(0, at), under, bangs, ...open.slice(at + 1)] });
  assert.ok(!strays.head && strays.hairFront + (strays.hairFrontFlow ?? 0) > 2, JSON.stringify(strays));
});
