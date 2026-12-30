// 役割: 「形の決まり」の契約テスト。パーカーの うしろの布の形と色。パーカー × 標準の台（輪郭・服の色の全部）で合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/wear-hood-cloth.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { HEAD_T, headPath, SHAPE_NAMES, shoulders } from '../../src/core/base.ts';
import { mix, pathPoints, sym } from '../../src/core/geom.ts';
import { CLOTH, CLOTH_NAMES } from '../../src/core/palette.ts';
import { wear } from '../../src/core/wear.ts';
import { colorGap, every, flipX, lumaOf } from './lib/face-paint.mjs';
import { OLD_INK } from './lib/face-tuck.mjs';

/** うしろに たまる布が、輪より これだけ暗い（明るさ 0 〜 255。奥に ある分だけ わずかに。いちばん 近い 緑・赤で 7.8。離しすぎない 決まりは 服㉞） */
const HOOD_DARKER = 7;

/** 折り目が 布より 暗い 分の 下限と 上限（強すぎると、小さい表示で 線が うるさい） */
const FOLD_STEP = [4, 30];

/** 折り目の 形の だめな所（右の 1 本）: 上のはしが 輪・あごの紙の うしろに かくれていない／下のはしの すぐ上（0.8）が 太い・布の外 */
const foldFault = (w, shape) => {
  const view = { x: 50, y: 56, span: 40 };
  const size = 640;
  const draw = (list, t) => raster(list, t, 16, view);
  const [fold, cloth, band, face] = [draw([w.behind[1]]), draw([w.behind[0]]), draw([w.front[1]]), draw([{ k: 'p', d: headPath(shape), f: '#ffffff' }], HEAD_T)];
  const first = fold.indexOf(1);
  const last = Math.floor(fold.lastIndexOf(1) / size);
  if (!band[first] && !face[first]) return `はじまりが 布の上に 出ている（高さ ${(56 + Math.floor(first / size) / 16).toFixed(1)}）`;
  let wide = 0;
  for (let x = 0; x < size; x++) wide += fold[(last - 13) * size + x];
  if (wide / 16 > 0.4) return `下のはしが 太い（${wide / 16}）`;
  return fold.some((v, p) => v && !cloth[p]) ? '布の外に 出ている' : null;
};
const hoodStep = (w) => lumaOf(w.front[1].f) - lumaOf(w.behind[0].f);

test('服⑳パーカーの うしろに のる布は、どの色でも 輪より暗い・折り目は 布より暗く、上のはしは 輪の うしろから 出る・下のはしは 布の中で 細く消える（服の色の全部・輪郭の全部）［F342］', () => {
  CLOTH.forEach((c, i) => {
    const w = wear(5, c, 0);
    assert.ok(hoodStep(w) >= HOOD_DARKER, `${CLOTH_NAMES[i]}: 差 ${hoodStep(w)}`);
    const fold = lumaOf(w.behind[0].f) - lumaOf(w.behind[1].f);
    assert.ok(fold >= FOLD_STEP[0] && fold <= FOLD_STEP[1], `${CLOTH_NAMES[i]}: 折り目 ${fold}`);
  });
  for (const shape of every('shape')) assert.equal(foldFault(wear(5, '#3b5b8c', shape), shape), null, SHAPE_NAMES[shape]);
});

test('検査が効いている 服⑳: 輪と 同じ明るさの 布・布の まん中から 始まる 折り目・太さの同じ 折り目 は 出る［F342］', () => {
  const w = wear(5, '#74533b', 0);
  assert.ok(hoodStep({ ...w, behind: [{ ...w.behind[0], f: '#84644e' }] }) < HOOD_DARKER);
  const fold = (d) => foldFault({ ...w, behind: [w.behind[0], { ...w.behind[1], d: `${d} ${flipX(d)}` }] }, 0);
  assert.match(fold('M71.6 76 C72.4 78 72.8 80 72.9 81.8 C72.4 79.6 72 78 71.6 76 Z'), /はじまり/);
  assert.match(fold('M65.4 74.6 C69 76 71.6 78.6 72.8 81.8 L71.9 81.8 C70.4 79 68.2 76.6 65.4 74.6 Z'), /下のはし/);
});

/** 肩の右がわを 見る範囲と 細かさ */
const HOOD_VIEW = { x: 50, y: 54, span: 40 };
const HOOD_RES = 32;

/**
 * パーカーの うしろに たまる布の 外のふち（右。高さは 体を下げる前の座標）:
 *   top = 布の 上のはし・end = [x, y] 外のふちが 肩の線に 着く点・
 *   lean = 着く所の 角（度。手前 0.5 の間。90 = 真下へ 着く・90 より大きい = 内へ 巻きこむ・小さいほど 寝ている）・rise = 着く点から 上のはしまでの 高さ・
 *   tuck = いちばん ふくらんだ所から、着く点までに 内へ 入る 長さ（0 = 巻きこまない）・
 *   curl = 反り返り: 下へ 1 進むごとの 外への 開きが、すぐ上より どれだけ 増えるか の いちばん大きい値（0 以下 = 外へ ふくらんだ 1 本の線）
 */
const hoodRim = (w) => {
  const size = HOOD_VIEW.span * HOOD_RES;
  const view = { ...HOOD_VIEW, y: HOOD_VIEW.y + w.drop };
  const [cloth, body] = [raster([w.behind[0]], undefined, HOOD_RES, view), raster([{ k: 'p', d: shoulders(w.neckline, w.drop), f: w.body }], undefined, HOOD_RES, view)];
  const edge = (row) => { for (let x = size - 1; x >= 0; x--) if (cloth[row * size + x]) return x; return -1; };
  const first = Math.floor(cloth.indexOf(1) / size);
  let row = first;
  while (row < size - 1 && !body[row * size + edge(row)]) row++;
  // 角は 画素でなく 線の点で測る（画素の きざみだと 1 度より 細かく 読めない）
  const low = HOOD_VIEW.y + row / HOOD_RES + w.drop;
  const line = pathPoints(w.behind[0].d, 200)[0].filter(([x, y]) => x > 60 && y <= low);
  const [b, a] = [line.at(-1), line.filter(([, y]) => y <= low - 0.5).at(-1)];
  const lean = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  let widest = 0;
  for (let r = first; r <= row; r++) widest = Math.max(widest, edge(r));
  const opens = [];
  for (let r = row - HOOD_RES; r > first + 2 * HOOD_RES; r -= HOOD_RES) opens.unshift((edge(r + HOOD_RES) - edge(r)) / HOOD_RES);
  return { top: HOOD_VIEW.y + first / HOOD_RES, end: [HOOD_VIEW.x + (edge(row) + 1) / HOOD_RES, HOOD_VIEW.y + row / HOOD_RES], lean, rise: (row - first) / HOOD_RES, tuck: (widest - edge(row)) / HOOD_RES, curl: Math.max(...opens.slice(1).map((v, i) => v - opens[i])) };
};

/**
 * うしろの布の だめな所（利用者が 見本 5 通りから 選んだ D = 肩の上に 低く のる布 を 基準に 決めた）:
 *   着く角 60 度より 寝ている = 肩の筋肉・台形の えり（寝て 細く のびる 37 度・反り返る 51 度）／反り返り 0.07 より 大 = 鐘・ケープ／
 *   上のはしが 71.5 より 上 = あごの 高さまで 上がる（4 回目の 指摘「そんなに 上がること ある？」の 形は 61.6。えりの 付け根 79.2 から 8 まで）／
 *   肩の線での はばが 首（20）の 2.3 倍より せまい = 首の横の 羽・2.8 倍より 広い = 肩先まで 広がる ケープ・いかり肩／
 *   肩の線からの 高さが 6 より 低い = 肩の線に 沿う すじ・11 より 高い = 首の うしろに 立つ 板
 */
const [HOOD_LEAN, HOOD_CURL, HOOD_TOP, HOOD_TIMES, HOOD_RISE] = [60, 0.07, 71.5, [2.3, 2.8], [6, 11]];

const hoodRimFault = (w) => {
  const { lean, curl, rise, top, end } = hoodRim(w);
  const times = ((end[0] - 50) * 2) / 20;
  const note = `角 ${lean.toFixed(1)}・反り返り ${curl.toFixed(3)}・上のはし ${top.toFixed(1)}・肩の線からの 高さ ${rise.toFixed(1)}・はば 首の ${times.toFixed(2)} 倍`;
  if (lean < HOOD_LEAN) return `寝ている: ${note}`;
  if (curl > HOOD_CURL) return `反り返る: ${note}`;
  if (top < HOOD_TOP) return `あごの 高さまで 上がる: ${note}`;
  if (times < HOOD_TIMES[0]) return `せまい: ${note}`;
  if (times > HOOD_TIMES[1]) return `広い: ${note}`;
  if (rise < HOOD_RISE[0]) return `つぶれている: ${note}`;
  return rise > HOOD_RISE[1] ? `立っている: ${note}` : null;
};

test('服㉕パーカーの うしろの布は、肩の上に 低く のる やわらかい 布に見える: 上のはしは あごより ずっと 下・はばは 首の 2.3 〜 2.8 倍・外のふちは 丸く ふくらんで 肩に 着く（あごの 高さまで 上がる 背もたれ・寝て のびる 肩の筋肉・外へ 反り返る ケープ・肩先まで 広がる 布・首の横の 羽 の どれにも見えない。輪郭の全部）［F340］', () => {
  assert.deepEqual(every('shape').flatMap((shape) => { const why = hoodRimFault(wear(5, '#3b5b8c', shape)); return why ? [`${SHAPE_NAMES[shape]}: ${why}`] : []; }), []);
});

test('検査が効いている 服㉕: 利用者に 指摘された 高い 布 2 つ（15 回目・16 回目の形）・寝て 細く のびる すそ・外へ 反り返る すそ・肩先まで 広がる 布・首の すぐ横で 終わる 布 は 出る［F340］', () => {
  const w = wear(5, '#3b5b8c', 0);
  const of = (d) => ({ ...w, behind: [{ k: 'p', d: sym(d), f: '#334455', s: '#334455', w: 0.6 }] });
  const why = (d) => hoodRimFault(of(d));
  assert.match(why('M50 61.8 L64.5 61.8 C72 61.8 75.3 69.4 75.5 76.6 C75.6 79.4 75.3 82 74.7 84.4 L50 88'), /あごの 高さ/);
  assert.match(why('M50 61.6 L65.6 61.6 C72.9 61.6 75.55 67.4 75.65 73.6 C75.75 78.2 74.9 80.8 72.6 82.6 L50 88'), /あごの 高さ/);
  const lying = 'M50 70.6 L58.6 70.6 C66.2 70 72 72.4 73.8 76.6 C75 79.4 76.4 82.6 82 85.6 L50 88';
  const flare = 'M50 70.2 L60.2 70.2 C64.4 70.5 68.6 72 71 74.9 C72.5 76.7 73.2 78.4 73.8 79.8 C74.3 81.2 75 82.2 76 83.2 L78.8 86 L50 88';
  for (const d of [lying, flare]) { assert.match(why(d), /寝ている/); assert.ok(hoodRim(of(d)).curl > HOOD_CURL * 2); }
  assert.ok(why('M50 72.4 L60 72.4 C67.5 72 77 75.4 82.6 81 C84.2 82.6 85.4 84.6 85.9 87 L50 92'), '肩先まで 広がる 布');
  assert.match(why('M50 73.4 L60 73.4 C63 73.2 66.4 75.2 67.8 78.2 C68.4 79.4 68.8 80.6 69 82 L50 88'), /せまい/);
});

/** 輪と たまる布の 色の差の 上限（同じ 布の 続きに 見える）。いちばん 遠い むらさき・グレーで 39、ほかは 24 まで。直す前は 黒 71・紺 65 */
const CLOTH_SAME = 42;
const clothApart = (w) => colorGap(w.front[1].f, w.behind[0].f);

test('服㉞パーカーの うしろに たまる布は、輪と 同じ 布の 続きに 見える 色（輪との 色の差が 小さい。服の色の全部）［F343］', () => {
  assert.deepEqual(CLOTH.flatMap((c, i) => { const v = clothApart(wear(5, c, 0)); return v <= CLOTH_SAME ? [] : [`${CLOTH_NAMES[i]}: ${v.toFixed(1)}`]; }), []);
});

/** 直す前の たまる布の 色の こさ（服の色から 暗くした 割合）。反例に 使う */
const CLOTH_OLD = { shade: 0.2 };

test('検査が効いている 服㉞: 服の色から 2 割 暗くした 布（直す前の 色）は、赤・青・緑などで 輪と 別の 物に 見える［F343］', () => {
  const bad = CLOTH.filter((c) => { const w = wear(5, c, 0); return clothApart({ ...w, behind: [{ ...w.behind[0], f: mix(c, OLD_INK, CLOTH_OLD.shade) }] }) > CLOTH_SAME; });
  assert.ok(bad.length >= 7, `${bad.length}`);
});
