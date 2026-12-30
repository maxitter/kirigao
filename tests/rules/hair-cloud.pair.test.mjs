// 役割: アフロ・パーマの形（丸い・山の連なり）と、耳のうしろで終わる所
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-cloud.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { applyT, every } from './lib/hairBase.mjs';
import { fullCloudHair, lowCloudHair, lowStraights, thinHead } from './lib/hairCloud.mjs';
import { roundHair } from './lib/hairHatSide.mjs';
import { endsAtEar } from './lib/hairTags.mjs';

// ⑭雲のふちの髪（アフロ）の下: 耳のうしろで終わる（耳の下・ほおの横に 髪を出さない）。紙の まっすぐな辺は 見せない
const END_RES = 4;
/**
 * うしろ髪の 下の終わり方の 破れを、文で返す（無ければ 空）:
 *   (1) 耳の紙の 下のはしより下に、うしろ髪が見えている（耳を描かない顔は、いちばん大きい耳の 下のはし 60.2 で見る）
 *   (2) うしろ髪の紙の 下の まっすぐな辺（L の辺。L が無い紙は 閉じる辺）の そば（紙のふちが太る 0.6 の中）に、うしろ髪が見えている
 *       （L がある紙の 閉じる辺＝帽子の高さの辺は、帽子の決まり・形のテスト ⑬ が見る）
 *   (3) 耳たぶと ほおの間に、うしろ髪が見えている: 耳の まん中より下の行で、耳の画素より 顔のまん中寄りに うしろ髪の画素がある
 *       （あごの細い輪郭では、耳の下半分と ほおが はなれて すき間ができる。そこから のぞく髪は、ほかの髪から はなれた 小さな切れはしに見える）
 */
const hairEndFaults = (art) => {
  const out = [];
  const p = paint(art, END_RES);
  const N = p.size;
  const hb = art.groups.findIndex((g) => g.key === 'hairBehind');
  const ears = art.groups.findIndex((g) => g.key === 'ears');
  let [earBottom, hairLow, earRow0, earRow1] = [-1, -1, N, -1];
  for (let i = 0; i < p.top.length; i++) {
    const row = Math.floor(i / N);
    const y = (row + 0.5) / END_RES;
    // 耳を描かない顔（ears は -1）で、背景の画素（-1）を 耳に数えない
    if (ears >= 0 && p.top[i] === ears) [earBottom, earRow0, earRow1] = [Math.max(earBottom, y), Math.min(earRow0, row), Math.max(earRow1, row)];
    if (p.top[i] === hb) hairLow = Math.max(hairLow, y);
  }
  if (hairLow > (earBottom < 0 ? 60.2 : earBottom)) out.push(`耳の下に 髪が見える（髪の下のはし ${hairLow.toFixed(2)}・耳の下のはし ${earBottom < 0 ? '耳なし' : earBottom.toFixed(2)}）`);
  // (3) 耳の まん中より下の行を、外から 顔のまん中へ たどる: 耳を見たあとに出てくる うしろ髪を数える
  let between = 0;
  for (let row = Math.ceil((earRow0 + earRow1) / 2); row <= earRow1; row++) {
    for (const side of [-1, 1]) {
      let earSeen = false;
      for (let x = side < 0 ? 0 : N - 1; side < 0 ? x < N / 2 : x >= N / 2; x -= side) {
        const t = p.top[row * N + x];
        if (t === ears) earSeen = true;
        else if (t === hb && earSeen) between++;
      }
    }
  }
  if (between > 0) out.push(`耳たぶと ほおの間に 髪が見える（${between} 画素）`);
  const g = art.groups[hb];
  const reach = Math.ceil(0.6 * END_RES);
  let seen = 0;
  for (const s of g.shapes) {
    if (s.k !== 'p') continue;
    for (const { a: a0, b: b0 } of lowStraights(s.d)) {
      const [a, b] = [applyT(g.t, a0), applyT(g.t, b0)];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * END_RES));
      for (let k = 0; k <= steps; k++) {
        const [x, y] = [Math.floor((a[0] + ((b[0] - a[0]) * k) / steps) * END_RES), Math.floor((a[1] + ((b[1] - a[1]) * k) / steps) * END_RES)];
        let hit = false;
        for (let dy = -reach; dy <= reach && !hit; dy++) {
          for (let dx = -reach; dx <= reach && !hit; dx++) {
            if (dx * dx + dy * dy > reach * reach || x + dx < 0 || y + dy < 0 || x + dx >= N || y + dy >= N) continue;
            hit = p.top[(y + dy) * N + x + dx] === hb;
          }
        }
        if (hit) seen++;
      }
    }
  }
  if (seen > 0) out.push(`まっすぐな辺が見える（${seen} 点）`);
  return out;
};
test('F124｜⑭耳のうしろで終わる髪（アフロ・パーマ）は、耳の下・ほおの横・耳たぶと ほおの間に 髪が見えない。紙の 下の まっすぐな辺は、どの輪郭・耳・帽子でも 見えない', () => {
  const bad = [];
  let seen = 0;
  assert.deepEqual(every('back').filter(endsAtEar), [18, 19]);
  for (const back of every('back').filter(endsAtEar)) {
    for (const shape of every('shape')) {
      for (const ear of every('ear')) {
        for (const kind of every('hat')) {
          seen++;
          const faults = hairEndFaults(faceArt({ ...BASE, back, shape, ear, hat: kind, front: 0 }));
          if (faults.length) bad.push(`back ${back} × ${SHAPE_NAMES[shape]}（shape ${shape}）× ear ${ear} × ${HAT_NAMES[kind]}（hat ${kind}）: ${faults.join(' / ')}`);
        }
      }
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 1200, `見た顔 ${seen}`);
});

test('F124｜検査が効いている ⑭: ぐるりと 1周の雲・丸い髪は、あごの細い輪郭で 耳の下に見える・下を まっすぐ切った髪は、切り口が見える', () => {
  // 直す前の形（ぐるりと 1周の雲）・その前の形（半径 35.5 の丸 1枚）: 逆三角の輪郭で、耳の下から ほおに沿って 髪が見える
  const narrow = faceArt({ ...BASE, back: 18, shape: 6, front: 0, hat: 0 });
  for (const old of [fullCloudHair(narrow), roundHair(narrow)]) assert.ok(hairEndFaults(old).some((f) => /耳の下に 髪が見える/.test(f)), hairEndFaults(old).join(' / '));
  // 耳の高さで まっすぐ切った 山形の紙: 顔の外に 切り口が見える
  const flatCut = { ...narrow, groups: narrow.groups.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: [{ k: 'p', d: 'M10 46 A40 34 0 0 1 90 46 L90 52 L10 52 Z', f: g.shapes[0].f }] } : g)) };
  assert.ok(hairEndFaults(flatCut).some((f) => /まっすぐな辺が見える/.test(f)), hairEndFaults(flatCut).join(' / '));
  // いまのアフロは、同じ輪郭で どちらも出ない
  assert.deepEqual(hairEndFaults(narrow), []);
});

test('F124｜検査が効いている ⑭: 耳の まん中より下で終わる雲は、あごの細い輪郭で 耳たぶと ほおの間に のぞく・耳を描かない ヘッドホンでも、丸い髪が 耳の下に見えるのを拾う', () => {
  // ほっそり × 小さい耳・逆三角・たまご × 小さい耳: 耳の下のはしより上で終わっていても、すき間から のぞく
  for (const [shape, ear] of [[2, 1], [6, 0], [1, 1]]) {
    const thin = thinHead(faceArt({ ...BASE, back: 18, shape, ear, front: 0, hat: 0 }), shape);
    assert.ok(hairEndFaults(lowCloudHair(thin)).some((f) => /耳たぶと ほおの間に 髪が見える/.test(f)), `shape ${shape} ear ${ear}: ${hairEndFaults(lowCloudHair(thin)).join(' / ')}`);
    assert.deepEqual(hairEndFaults(thin), []);
  }
  // ヘッドホン（耳を描かない）: 背景を 耳に数えず、いちばん大きい耳の 下のはし 60.2 で見る
  const phones = faceArt({ ...BASE, back: 18, front: 0, hat: 11 });
  assert.equal(phones.groups.findIndex((g) => g.key === 'ears'), -1);
  assert.ok(hairEndFaults(roundHair(phones)).some((f) => /耳の下に 髪が見える.*耳なし/.test(f)), hairEndFaults(roundHair(phones)).join(' / '));
  assert.deepEqual(hairEndFaults(phones), []);
  // 耳の下にも 丸い紙を置いた パーマ（ひとつ前の形）: 耳の下に 髪が見える
  const curly = faceArt({ ...BASE, back: 19, shape: 6, front: 0, hat: 0 });
  assert.ok(hairEndFaults(lowPermHair(curly)).some((f) => /耳の下に 髪が見える/.test(f)), hairEndFaults(lowPermHair(curly)).join(' / '));
  assert.deepEqual(hairEndFaults(curly), []);
});

/** 反例の小道具: 耳の下にも 丸い紙を置いた パーマ（ひとつ前の形。奥の丸い紙が 大きく、耳の下に 丸い紙が 左右 2枚ずつ） */
function lowPermHair(art) {
  return {
    ...art,
    groups: art.groups.map((g) => {
      if (g.key !== 'hairBehind') return g;
      const f = g.shapes[0].f;
      const low = [[15.76, 61.7, 8], [21.22, 55.98, 7.2]].flatMap(([dx, y, r]) => [{ k: 'c', x: 50 + dx, y, r, f }, { k: 'c', x: 50 - dx, y, r, f }]);
      return { ...g, shapes: [{ k: 'c', x: 50, y: 41.5, r: 26.5, f }, ...low, ...g.shapes.slice(1)] };
    }),
  };
}
