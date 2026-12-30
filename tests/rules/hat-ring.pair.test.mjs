// 役割: 輪になったかぶり物（王冠）は、頭がその中を通って見える（頭の前に貼ったように見えない）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして、塗った画素で測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-ring.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { hat as hatShapes } from '../../src/core/hats.ts';
import { wornFace } from '../../src/core/pairs.ts';
import { lineOf } from '../../src/core/pattern/seatLine.ts';
import { HAT_SITS } from '../../src/core/pattern/wornData.ts';
import { depth } from '../../src/elements/gaze.ts';
import { every } from './lib/hairBase.mjs';

const RES = 4;
/** 輪の中にある髪。しっぽ（hairTail）は、輪の外の うしろで結ぶので のぞく */
const HAIR = /^hair(?!Tail)/;
/** 輪のまん中（枠の x の 50 ± MID）で、奥のふちの上へ髪がこれより高く出たら「輪の中から出ている」（枠の座標。画素の丸めの分、作りの決まり 0.6 よりゆるい） */
const [MID, OUT] = [6, 1];
/** うしろへ回してよいのは、これ以上は出ている時だけ（作りの決まり 0.6 から、画素の丸めの分を引く） */
const LEAST = 0.25;
const RINGS = every('hat').filter((hat) => HAT_SITS[hat] === 'ring');
const inner = (hat) => hatShapes(hat, '#888888').inner ?? 0;

/** 奥のふちを髪の手前へ戻した絵（直す前の描き方） */
function unring(art) {
  const rim = art.groups.find((g) => g.key === 'hatBehind');
  return { ...art, groups: art.groups.filter((g) => g !== rim).map((g) => (g.key === 'hat' ? { ...g, shapes: [...rim.shapes, ...g.shapes] } : g)) };
}

/** 奥のふちが髪の手前にある絵で、その上へ髪が出ている高さ（枠の座標。出ていなければ 0 以下） */
function over(art, rims) {
  const hat = art.groups.find((g) => g.key === 'hat');
  const p = paint({ ...art, groups: [...art.groups.filter((g) => HAIR.test(g.key)), { ...hat, shapes: hat.shapes.slice(0, rims) }] }, RES);
  const rim = p.keys.indexOf('hat');
  let most = -Infinity;
  for (let x = Math.round((50 - MID) * RES); x <= (50 + MID) * RES; x++) {
    let [hair, edge] = [Infinity, Infinity];
    for (let y = p.size - 1; y >= 0; y--) {
      const at = y * p.size + x;
      if (p.masks[rim][at]) edge = y;
      if (p.masks.some((mask, i) => i !== rim && mask[at])) hair = y;
    }
    most = Math.max(most, (edge - hair) / RES);
  }
  return most;
}

test('F371｜王冠の奥のふちは、上へ出る髪のうしろ: どの前髪 × うしろ髪でも、奥のふちが髪の手前に乗ったまま、その上へ髪が出ない。うしろへ回すのは、本当に上へ髪が出る組だけ', () => {
  assert.ok(RINGS.length > 0);
  const bad = [];
  let [behind, front] = [0, 0];
  for (const hat of RINGS) {
    assert.ok(inner(hat) > 0, `かぶり物 ${hat}: 輪になっているのに、奥のふち（hats.ts の inner）が無い`);
    for (const bangs of every('front')) for (const back of every('back')) {
      const face = { ...BASE, hat, front: bangs, back };
      if (wornFace(face) !== face) continue;
      const art = faceArt(face);
      const moved = art.groups.some((g) => g.key === 'hatBehind');
      if (moved) behind++;
      else front++;
      const high = over(moved ? unring(art) : art, inner(hat));
      if (moved ? high < LEAST : high > OUT) bad.push(`前髪 ${bangs} × うしろ髪 ${back}（奥のふちは髪の${moved ? 'うしろ' : '手前'}）: ${high}`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(behind > 0 && front > 0, '両方の描き方を見ている');
});

test('F371｜奥のふちを後ろへ回した顔では、輪の紙は減らない・髪より後ろに描く', () => {
  const [hat] = RINGS;
  const papers = (face, key) => faceArt({ ...BASE, hat, ...face }).groups.find((g) => g.key === key)?.shapes.length ?? 0;
  const [plain, tall] = [{ front: 2 }, { front: 30 }];
  assert.equal(papers(plain, 'hatBehind'), 0);
  assert.equal(papers(tall, 'hatBehind'), inner(hat));
  assert.equal(papers(tall, 'hat') + inner(hat), papers(plain, 'hat'));
  const keys = faceArt({ ...BASE, hat, front: 14, back: 15 }).groups.map((g) => g.key);
  assert.ok(keys.indexOf('hatBehind') < keys.findIndex((key) => /^hair/.test(key)));
});

test('検査が効いている: 奥のふちを髪の手前へ戻すと（直す前の絵）、モヒカン・おだんご・アフロで 出る', () => {
  const [hat] = RINGS;
  for (const face of [{ front: 30 }, { front: 14 }, { front: 2, back: 15 }, { front: 18, back: 18 }]) {
    const art = faceArt({ ...BASE, hat, ...face });
    assert.ok(over(unring(art), inner(hat)) > OUT, JSON.stringify(face));
  }
});

test('F373｜王冠の前と奥のふちは、顔が動いても一緒に動く（逆へ動いて、2つに割れない）', () => {
  assert.equal(depth('hatBehind'), depth('hat'));
  assert.notEqual(depth('hat'), depth('hairBehind'), '髪とは、ちがう奥行き');
});

/** 毛束の紙の根もと（いちばん低い所から 0.5 の中）が、土台の下のふち（生えぎわ）より 上に残っている高さの最大（髪の座標） */
function rootGap(front) {
  const groups = faceArt({ ...BASE, front }).groups;
  const [base, flow] = ['hairFront', 'hairFrontFlow'].map((key) => groups.find((g) => g.key === key).shapes);
  const xs = Array.from({ length: 241 }, (_, i) => 20 + i / 4);
  const hem = lineOf([[base, ONE]], xs, 'low');
  return Math.max(...flow.map((paper) => {
    const low = lineOf([[[paper], ONE]], xs, 'low');
    const foot = Math.max(...low.filter(Number.isFinite));
    return Math.max(...low.map((y, i) => (y > foot - 0.5 && Math.abs(xs[i] - 50) < BROW ? hem[i] - y : -Infinity)));
  }));
}
const ONE = [1, 0, 0, 1, 0, 0];
/** おでこの上の生えぎわ（まん中から）。この外は、こめかみの横のふち */
const BROW = 15;
test('F372｜ソフトモヒカンの毛束の根もとは、生えぎわまで続く（四角い切り口を、王冠の下の髪の中に残さない）', () => {
  const gap = rootGap(30);
  // 生えぎわより 0.3 は下まで続ける（ちょうど生えぎわで終えると、角の丸みの分だけ 切り口が見える。直す前は 0.05）
  assert.ok(gap <= -0.3, `毛束が、生えぎわの下まで続いていない（${-gap}）`);
});
