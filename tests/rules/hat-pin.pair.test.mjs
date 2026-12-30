// 役割: 髪にとめるかざり（リボン・ヘアピン・花）は、髪の上にとまる
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-pin.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { RES, every } from './lib/hairBase.mjs';
import { wearing } from './lib/hairHatSide.mjs';
import { HAIR_KEY, PINS, SEAT_RES, seatFor, seatHeads, unseat } from './lib/hairPins.mjs';
import { tagged } from './lib/hairTags.mjs';

/** ヘアピン・花かざりの紙のうち、髪の上に のっていない割合（肌・背景の上） */
const offHair = (art) => {
  const p = paint(art, RES);
  const pin = p.masks[p.keys.indexOf('hat')];
  const hairs = p.keys.flatMap((k, i) => (/^hair/.test(k) ? [p.masks[i]] : []));
  let [n, off] = [0, 0];
  for (let q = 0; q < pin.length; q++) if (pin[q]) [n, off] = [n + 1, off + (hairs.some((m) => m[q]) ? 0 : 1)];
  return off / n;
};
/** 前髪の土台が 頭の上を おおわない髪（なし・坊主・ツーブロック・ソフトモヒカン）は、髪の無い頭と同じ扱い（描くかどうかは draw.ts） */
const BARE_FRONTS = tagged('front', 'bareTop');
test('F180｜帽⑩ヘアピンは、どの前髪でも 髪の上に とまる（おでこの肌に 貼りついて見えない）', () => {
  const bad = every('front').filter((front) => !BARE_FRONTS.includes(front)).map((front) => [front, offHair(faceArt({ ...BASE, hat: 9, front, back: 0 }))]).filter(([, rate]) => rate > 0.12);
  assert.deepEqual(bad, []);
  // 検査が効いている: 生えぎわの下に置いたピン（分け目の広い前髪で、肌の上に のる）
  const low = [{ k: 'p', d: 'M63.5 32.8 L71 36.4 M62.2 36 L69.7 39.6', s: '#888888', w: 2 }];
  assert.ok(offHair(wearing(unseat(faceArt({ ...BASE, hat: 9, front: 16, back: 0 }), 9, 16), low)) > 0.5);
});

/** ピンの紙の まわり PIN_IN（枠の座標）に、頭（髪）の外の 背景がある 点の数 */
const PIN_IN = 0.8;
const pinOut = (face, pin) => {
  // 髪の輪郭は、かぶり物を 外しただけの 同じ顔で見る（ベリーショートは、かぶり物があると 髪の厚みが ちがう）
  const worn = faceArt({ ...BASE, ...face });
  const bald = paint({ ...worn, groups: worn.groups.filter((g) => g.key !== 'hat') }, 8);
  const p = paint(pin ? wearing(faceArt({ ...BASE, ...face }), [pin]) : faceArt({ ...BASE, ...face }), 8);
  const mask = p.masks[p.keys.indexOf('hat')];
  const near = Array.from({ length: 16 }, (_, i) => Math.round(PIN_IN * 8 * Math.sin((i * Math.PI) / 8)) * p.size + Math.round(PIN_IN * 8 * Math.cos((i * Math.PI) / 8)));
  let n = 0;
  for (let q = 0; q < mask.length; q++) if (mask[q] && near.some((d) => bald.top[q + d] < 0)) n++;
  return n;
};
test('F181｜帽㉔ヘアピンは 2本とも、先まで 髪の中に おさまる（輪郭の外へ 出ない。前髪の全部・輪郭の全部）', () => {
  const heads = [...every('front').filter((front) => !BARE_FRONTS.includes(front)).map((front) => ({ front, back: 0 })), ...every('shape').flatMap((shape) => [{ front: 8, back: 0, shape }, { front: 3, back: 3, shape }])];
  assert.deepEqual(heads.filter((face) => pinOut({ hat: 9, ...face }) > 0), []);
  // 検査が効いている: 下の1本の 先が 髪の外へ出る 2本
  assert.ok(pinOut({ hat: 9, front: 8, back: 0 }, { k: 'p', d: 'M66.8 31.1 L73.2 26.9 M69.6 33.7 L76 29.5', s: '#888888', w: 2 }) > 20);
});

/** 髪かざりの紙が 髪（刈った面は のぞく）でない所に 乗る面積。背景の上は 数えない（リボンの羽は 頭の外へ 少し出てよい）。outside = true なら 背景の上も 数える（低い ツーブロックは 背景にも 乗せない） */
const offSeat = (art, outside = false) => {
  const p = paint(art, SEAT_RES);
  const under = paint({ ...art, groups: art.groups.filter((g) => g.key !== 'hat' && g.key !== 'hatBehind') }, SEAT_RES);
  const mask = p.masks[p.keys.indexOf('hat')];
  let n = 0;
  for (let q = 0; q < mask.length; q++) if (mask[q] && (under.top[q] >= 0 ? !HAIR_KEY.test(under.keys[under.top[q]]) : outside)) n++;
  return n / SEAT_RES ** 2;
};
/** かざりの紙の まわり room（枠の座標）に、肌・刈った面がある 点の数 */
const nearSkin = (art, room) => {
  const p = paint(art, SEAT_RES);
  const under = paint({ ...art, groups: art.groups.filter((g) => g.key !== 'hat' && g.key !== 'hatBehind') }, SEAT_RES);
  const mask = p.masks[p.keys.indexOf('hat')];
  const near = Array.from({ length: 24 }, (_, i) => Math.trunc(room * SEAT_RES * Math.sin((i * Math.PI) / 12)) * p.size + Math.trunc(room * SEAT_RES * Math.cos((i * Math.PI) / 12)));
  let n = 0;
  for (let q = 0; q < mask.length; q++) if (mask[q] && near.some((d) => under.top[q + d] >= 0 && !HAIR_KEY.test(under.keys[under.top[q + d]]))) n++;
  return n;
};
/** まわりに 残す髪（決まりは 1。足りない分 0.2 までは 動かさない・画素の 丸め 0.1） */
const [PIN_KEEP, PIN_NEED] = [0.7, 1.1];
test('F180｜かざり①リボン・ヘアピン・花は、どの前髪でも 全部 髪の上に とまる（肌・刈った面に 1画素も 乗らず、まわりに 髪が 残る）。前髪に 合わせた ずらしは どれも 要る', () => {
  const moved = [];
  for (const kind of PINS) for (const face of seatHeads(kind)) {
    const [art, name] = [faceArt(face), `${HAT_NAMES[kind]} × ${FRONT_NAMES[face.front]} × うしろ髪 ${face.back}`];
    assert.equal(offSeat(art), 0, name);
    assert.equal(nearSkin(art, PIN_KEEP), 0, `${name}: まわりに 髪が 残らない`);
    if (face.back === 0 && seatFor(art)) moved.push([art, kind, face.front, name]);
  }
  assert.ok(moved.length >= 6, `${moved.length}`);
  // ずらした組は どれも、いつもの 置き方だと まわりに 髪が 残らない（低い ツーブロックは 背景にも 乗せない）。要らない ずらしを 残さない
  let touch = 0;
  for (const [art, kind, front, name] of moved) {
    const usual = unseat(art, kind, front);
    assert.ok(front === 25 ? offSeat(usual, true) > 0.2 : nearSkin(usual, PIN_NEED) > 0, `要らない ずらし: ${name}`);
    if (offSeat(usual, front === 25) > 0.2) touch++;
  }
  // 検査が効いている: 前髪に 合わせずに 置くと、肌・刈った面・低い髪の外に はっきり 乗る組が ある
  assert.ok(touch >= 4, `${touch}`);
});
