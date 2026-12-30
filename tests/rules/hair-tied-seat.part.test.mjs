// 役割: おだんご・結び目の置き場所と、結んだ束・集めた髪の色
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-tied-seat.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES, back as backOf } from '../../src/core/hairBack.ts';
import { CAP, isTie, paper, rehair } from './lib/hairBase.mjs';
import { D, H, HEAD_EDGE, areaOf, inside, joinOf, loopsOf, rightAt } from './lib/hairLoops.mjs';
import { BACK9_SEAT_FRONTS, BACK9_seat } from './lib/hairSeat.mjs';
import { BACK9_TOPS, BACK9_ballOf } from './lib/hairTied.mjs';

/** 結び目の 帯: まん中の点と、下のはし（線の太さを ふくむ） */
const tieBox = (sh) => { const pts = loopsOf(sh.d).flat(); const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, low: Math.max(...ys) + sh.w / 2 }; };
/** 玉の 見えている 割合の 下限（ふつうの 高さの 前髪で） */
const BACK9_SHOWN = 0.72;
test('F97｜うしろ髪 31: 頭の上の おだんごは、玉の 7 割より 多くが 頭の上に 見える（頭に もぐって ふたの つまみに 見えない）・下は 頭の紙に かくれる', () => {
  for (const back of BACK9_TOPS) for (const front of BACK9_SEAT_FRONTS) {
    const { shown } = BACK9_seat(faceArt({ ...BASE, back, front, hat: 0 }));
    assert.ok(shown > BACK9_SHOWN && shown < 0.98, `${BACK_NAMES[back]} × 前髪 ${front}: ${shown.toFixed(2)}`);
  }
  const at = (y) => BACK9_seat(rehair(faceArt({ ...BASE, back: 15, front: 3 }), { hairBehind: [CAP, { k: 'e', x: 50, y, rx: 7.6, ry: 6.4, f: '#5f4231' }, { k: 'p', d: `M46 ${y} L50 ${y - 2} L54 ${y} Z`, f: '#7a6050', lift: 0 }] })).shown;
  assert.ok(at(15) < BACK9_SHOWN * 0.95, `反例: 頭に もぐる 玉 ${at(15).toFixed(2)}`);
  assert.ok(at(8) >= 0.98, `反例: 頭から 浮いた 玉 ${at(8).toFixed(2)}`);
});

/** うなじの外のふち（右）から、低い所で結んだ ゴムの まん中までの 横の距離 */
const NAPE_EDGE = 'M50 56 L67.4 56 C67.8 63 66.8 69.4 64.4 74.4 C63 77.4 62.4 80 62.2 84 L50 84 Z';
const offNeck = (sh) => { const { x, y } = tieBox(sh); return x - rightAt(NAPE_EDGE, y); };
/** 低めのおだんごの 玉が、うなじの髪の 外のふちより 内へ 入る 長さ（負は はなれている） */
const BACK10_napeLap = (e) => rightAt(NAPE_EDGE, e.y) - (e.x - e.rx);
test('F91・F128｜うしろ髪 32: 低い所で結ぶ髪の 結び目・低めのおだんごの 玉は、首の横に つく（首から 浮いて、下に 背景の窓が あかない）', () => {
  const low = BACK9_ballOf(backOf(17, H, D).shoulder);
  assert.ok(BACK10_napeLap(low) > 2, `低めのおだんご: ${BACK10_napeLap(low).toFixed(1)}`);
  assert.ok(BACK10_napeLap({ x: 75.4, y: 70.6, rx: 7.4 }) < 0, '反例: 直す前の 玉（首から はなれて、細い 付け根で つながる）');
  for (const k of [11, 13]) { const { behind, shoulder = [] } = backOf(k, H, D); const t = [...behind, ...shoulder].find((s) => isTie(s) && tieBox(s).x > 50); assert.ok(offNeck(t) < 4, `${BACK_NAMES[k]}: ${offNeck(t).toFixed(1)}`); }
  assert.ok(offNeck({ ...paper('M71.4 68.8 Q71 71.5 72.6 74.2'), w: 2.4 }) > 4 * 1.2, '反例: 浮いた 結び目');
});

test('F129｜うしろ髪 35: ハーフツインの 結んだ束は、上から毛先まで 手前（つなぎの紙が 束を 途中で おおわない）', () => {
  const cut = (join, lockD) => { const [a, b] = [loopsOf(join.d), loopsOf(lockD)]; return areaOf((x, y) => inside(a, x, y) && inside(b, x, y), [44, 72]); };
  assert.ok(cut(joinOf(32), backOf(32, H, D).over[2].d) < 0.5, `${cut(joinOf(32), backOf(32, H, D).over[2].d).toFixed(2)}`);
  assert.ok(cut(joinOf(32), 'M77.4 30 L87.4 30 L86.3 67 L76.9 56 Z') > 0.5 * 2, '反例: 内がわへ 寄った 束');
});

test('F131｜うしろ髪 36: 頭へ 集めた髪は、頭の髪と ちがう色の紙（同じ色だと、集めた髪の上に 頭の外形の線だけが 残る）・ハーフアップの 横の束は 前髪の下から 始まる', () => {
  // 頭の外へ 少しだけ 出て、頭の中へ つづく 奥の紙 ＝ 集めた髪
  const head = loopsOf(HEAD_EDGE);
  const gathers = (s) => { if (s.k !== 'p' || !s.f) return false; const own = loopsOf(s.d); const [on, off] = [true, false].map((want) => areaOf((x, y) => inside(own, x, y) && inside(head, x, y) === want, [8, 43])); return on > 12 && off > 1 && off < on * 1.6; };
  const flaws = (behind) => behind.filter((s) => gathers(s) && s.f === H).length;
  for (const k of [10, 32]) { const { behind, tail } = backOf(k, H, D); assert.equal(flaws([...behind, ...tail]), 0, BACK_NAMES[k]); assert.ok([...behind, ...tail].some((s) => gathers(s) && s.f !== H), `${BACK_NAMES[k]}: 集めた髪が 見つからない`); }
  // 頭の上の おだんごは 玉が 集めた髪: 下が 頭の中へ つづき、頭の髪と ちがう色（同じ色だと 頭と つながった こぶに 見える）
  const under = (s) => Math.max(...(s.k === 'e' ? [s.y + s.ry] : loopsOf(s.d).flat().map((p) => p[1]))) - 16.5;
  for (const k of BACK9_TOPS) { const ball = BACK9_ballOf(backOf(k, H, D).behind); assert.ok(ball.f !== H && under(ball) > 1, `${BACK_NAMES[k]}: ${ball.f}・頭の中へ ${under(ball).toFixed(1)}`); }
  // おだんご2つ: 玉の 内がわ・下が 頭の中へ つづく（細い 首で つながない）
  const lap = (e) => areaOf((x, y) => ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 < 1 && inside(head, x, y), [8, 43]);
  const side = BACK9_ballOf(backOf(16, H, D).behind);
  assert.ok(side.f !== H && lap(side) > 5, `おだんご2つ: ${side.f}・頭の中へ ${lap(side).toFixed(1)}□`);
  assert.ok(lap({ x: 79.7, y: 19.6, rx: 7, ry: 5.8 }) < 1, '反例: 直す前の 玉（頭から はなれて、細い 付け根で つながる）');
  assert.equal(flaws([{ ...paper('M50 11.8 L53 11.8 C54 14.6 57.6 17.4 63 21 L62 26 L50 26 Z'), f: H }]), 1, '反例: 頭と 同じ色');
  const top = (d) => Math.min(...loopsOf(d).flat().map((p) => p[1]));
  assert.ok(top(backOf(25, H, D).shoulder[0].d) < 40 && top('M72 50 L79 50 L79 84 L72 84 Z') > 40);
});
