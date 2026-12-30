// 役割: 帽子の高さで切った髪の、段・切り口
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-cut.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { hy } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { hatSide } from '../../src/core/hatSide.ts';
import { SIDE_RES, roundHair, sideFaces } from './lib/hairHatSide.mjs';

const SIDE_STEP_MAX = 0.3;
/**
 * 丸く収めた弧の終わり（切り抜きの いちばん下の高さ）の すぐ下で、髪のはしが 弧の終わりより 外へ出ている幅（枠の座標）。弧の無い顔は null。
 * 弧より下は切らないので、弧の終わりが 髪のはしに届いていないと、そこに 水平な段が残る
 */
const sideStep = (art) => {
  if (!art.hatClip) return null;
  const m = art.hatClip.match(/^M-40 (-?[\d.]+) H(-?[\d.]+) .* (-?[\d.]+) \1 H140/);
  assert.ok(m, `読めない切り抜き: ${art.hatClip}`);
  const [bottom, leftEnd, rightEnd] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const p = paint({ ...art, groups: art.groups.filter((g) => g.clip === 'hair') }, SIDE_RES);
  const row = Math.ceil(bottom * SIDE_RES);
  let [lo, hi] = [Infinity, -Infinity];
  for (let c = 0; c < p.size; c++) {
    if (p.top[row * p.size + c] < 0) continue;
    [lo, hi] = [Math.min(lo, c / SIDE_RES), Math.max(hi, (c + 1) / SIDE_RES)];
  }
  return Math.max(hi - rightEnd, leftEnd - lo, 0);
};
/**
 * 横線で切った顔（弧にしていない顔）で、切り口が 帽子の外に見えている幅（枠の座標）。弧のある顔・髪を切らない帽子は null。
 * 切り口の すぐ下の行が 帽子で切る髪・すぐ上の行が 帽子でも髪でもない、という画素が 横に続く いちばん長い長さ
 */
const sideNub = (art) => {
  if (art.hatY === null || art.hatClip) return null;
  const p = paint(art, SIDE_RES);
  const hair = new Set(art.groups.flatMap((g, i) => (g.clip === 'hair' ? [i] : [])));
  const hatAt = p.keys.indexOf('hat');
  const row = Math.ceil(hy(art.hatY) * SIDE_RES - 0.5);
  let [run, best] = [0, 0];
  for (let c = 0; c < p.size; c++) {
    const above = p.top[(row - 1) * p.size + c];
    run = hair.has(p.top[row * p.size + c]) && above !== hatAt && !hair.has(above) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best / SIDE_RES;
};
test('F183・F184｜⑪帽子の高さで切った髪は、丸く収めた弧の終わりに 段が残らない・横線の切り口が 帽子の外に見えない', () => {
  const bad = [];
  let [arcs, flats] = [0, 0];
  for (const [kind, back, bangs, art] of sideFaces()) {
    const [step, nub] = [sideStep(art), sideNub(art)];
    if (step !== null) arcs++;
    if (nub !== null) flats++;
    if (step !== null && step >= SIDE_STEP_MAX) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）× back ${back} × front ${bangs}: 弧の終わりに 段 ${step}`);
    if (nub !== null && nub >= SIDE_STEP_MAX) bad.push(`${HAT_NAMES[kind]}（hat ${kind}）× back ${back} × front ${bangs}: 帽子の外に 切り口 ${nub}`);
  }
  assert.deepEqual(bad, []);
  // 相手が 空になっていない（弧にする顔・横線で切る顔の どちらも ある）
  assert.ok(arcs >= 150 && flats >= 300, `弧 ${arcs}・横線 ${flats}`);
});

test('F183・F184｜検査が効いている ⑪: 弧の終わりを 内へ寄せた切り抜きは 段として・すその角の無い バケットハット × アフロは 切り口として出る', () => {
  // ベレー帽 × アフロ: 弧の終わり（左右）を 1 内へ寄せる（弧の終わりは、髪のはしより 0.6 外に取ってあるので、残る段は 0.4〜0.7）
  const beret = faceArt({ ...BASE, hat: 6, front: 18, back: 18 });
  assert.equal(sideStep(beret), 0);
  const [, , leftEnd, rightEnd] = beret.hatClip.match(/^M-40 (-?[\d.]+) H(-?[\d.]+) .* (-?[\d.]+) \1 H140/);
  const narrow = beret.hatClip.replaceAll(rightEnd, String(Number(rightEnd) - 1)).replaceAll(leftEnd, String(Number(leftEnd) + 1));
  assert.notEqual(narrow, beret.hatClip);
  assert.ok(sideStep({ ...beret, hatClip: narrow }) >= SIDE_STEP_MAX, `段 ${sideStep({ ...beret, hatClip: narrow })}`);
  // バケットハット × 丸い大きな髪: 丸く収めずに 横線で切ると、つばの上に 髪の切り口が 1 以上 見える（直す前の絵）
  const bucket = faceArt({ ...BASE, hat: 4, front: 18, back: 18 });
  assert.ok(bucket.hatClip, 'バケットハット × アフロは、丸く収める');
  assert.ok(sideNub({ ...roundHair(bucket), hatClip: undefined }) >= 1, `切り口 ${sideNub({ ...roundHair(bucket), hatClip: undefined })}`);
});

test('F195｜帽×髪②帽子の横の 丸い切り抜きは、帽子の下に見えている髪の幅だけで決まる（切る高さより上の、帽子にかくれた所の広がりを 数えない）', () => {
  // 小道具: 切る高さ 30・帽子の角 80。見えている髪は 右 92 まで（円）。切る高さより上だけに、枠の外まで のびる毛束
  const cloud = { key: 'hairBehind', clip: 'hair', shapes: [{ k: 'c', x: 50, y: 34, r: 42, f: '#000' }] };
  const above = { key: 'hairFrontFlow', clip: 'hair', shapes: [{ k: 'p', d: 'M50 4 L118 10 L118 26 L50 29 Z', f: '#000' }] };
  const clip = hatSide([cloud], 30, 80);
  assert.ok(clip);
  assert.equal(hatSide([cloud, above], 30, 80), clip);
  // 切る高さを またいで下りる毛束は、切る高さから下の幅を 数える
  const across = { ...above, shapes: [{ k: 'p', d: 'M50 4 L118 10 L98 34 L50 34 Z', f: '#000' }] };
  assert.notEqual(hatSide([cloud, across], 30, 80), clip);
  // 見えない毛束しか 帽子より外へ出ていなければ、切り抜きは 作らない（横線で切る）
  assert.equal(hatSide([above], 30, 80), undefined);
});
