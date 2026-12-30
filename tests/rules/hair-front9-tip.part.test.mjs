// 役割: 前髪の毛先の並び（ギザギザ・ツイストパーマ・M字・ソフトモヒカン・両はし）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front9-tip.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { FRONT9_OLD_SHEER, FRONT9_RES, FRONT9_art, FRONT9_free, FRONT9_hem, FRONT9_isHair, FRONT9_paper, FRONT9_say, FRONT9_tips } from './lib/hairFront9.mjs';

/** 先の 向き: 右へ 寄る（左の辺が 長い）＝ 1・左へ 寄る ＝ -1・どちらでもない ＝ 0 */
const FRONT9_lean = ({ left, right }, ratio) => (left > right * ratio ? 1 : right > left * ratio ? -1 : 0);
test('F47｜FRONT9 ギザギザ: どの束も 長い ゆるい辺と 短い辺を 持ち、先の 向きが そろう（同じ 三角が まっすぐ 並ぶ ジグザグに 見えない）。深さは 不ぞろい', () => {
  const tips = FRONT9_tips(FRONT9_art(19));
  assert.ok(tips.length >= 5, `${tips.length}`);
  assert.deepEqual(tips.map((t) => FRONT9_lean(t, 1.8)), tips.map(() => 1), FRONT9_say(tips));
  const deep = tips.slice(0, -1).map((t) => t.down);
  assert.ok(Math.max(...deep) > Math.min(...deep) * 2, FRONT9_say(deep));
});

test('F47｜検査が効いている FRONT9 ギザギザ: 左右の辺が 同じ 三角の 列（直す前の形）は 出る', () => {
  const was = FRONT9_free(FRONT9_art(19), (shapes) => [...shapes.slice(0, 3), FRONT9_paper('M26 14 L29 40 L32.9 46.6 L37 39.2 L39.5 42.7 L42.5 40.5 L47.3 47.3 L52.9 37.2 L56.1 45 L58.5 42.2 L63.4 46.6 L70.4 39 L72 14 Z')]);
  assert.ok(FRONT9_tips(was).filter((t) => FRONT9_lean(t, 1.8) === 1).length <= 1);
});

test('F48｜FRONT9 ツイストパーマ: 額の 毛先は 右へ 巻く束と 左へ 巻く束が どちらも 2 つ 以上（先が 全部 右を 向く かぎ爪の 列に 見えない）。先は 丸い', () => {
  const art = FRONT9_art(34);
  const [tips, h] = [FRONT9_tips(art), FRONT9_hem(art)];
  const leans = tips.map((t) => FRONT9_lean(t, 1.25));
  assert.ok([1, -1].every((way) => leans.filter((v) => v === way).length >= 2), FRONT9_say(tips));
  for (const { x, y } of tips) {
    let [a, b] = [x * FRONT9_RES, x * FRONT9_RES];
    while (h[a] > y - 1) a--;
    while (h[b] > y - 1) b++;
    assert.ok((b - a) / FRONT9_RES >= 2.3, `先（${x}, ${y}）の 1 上の はば ${(b - a) / FRONT9_RES}`);
  }
});

test('F48｜検査が効いている FRONT9 ツイストパーマ: 全部の先が 右へ 曲がる 列（直す前の形）は 出る', () => {
  const was = FRONT9_free(FRONT9_art(34), (shapes) => [...shapes.slice(0, 3), FRONT9_paper('M26 14 L29.4 38.6 L36.4 44.6 L38 36.3 L43.8 42.4 L47 39 L54.2 46.2 L55.4 35.4 L61.4 43.4 L64 38.9 L69.2 45.4 L70.6 38.8 L72 14 Z')]);
  assert.equal(FRONT9_tips(was).filter((t) => FRONT9_lean(t, 1.25) === -1).length, 0);
});

/** M字: まん中の でっぱりの はば（そりこみの 峰と 底の まん中の 高さで 測る）。測った数: 直す前 12.9 → 今 16.1 */
const FRONT9_widow = (art) => {
  const h = FRONT9_hem(art);
  const mid = 50 * FRONT9_RES;
  const peak = Math.min(...h.slice(34 * FRONT9_RES, mid));
  const line = (h[mid] + peak) / 2;
  let [a, b] = [mid, mid];
  while (h[a] > line) a--;
  while (h[b] > line) b++;
  return { wide: (b - a) / FRONT9_RES, deep: h[mid] - peak };
};
const FRONT9_WIDOW = 15;
test('F49｜FRONT9 M字: まん中の でっぱりは 広く ゆるい 弧（せまい 舌・くちばしに 見えない）。そりこみは 見える 深さ', () => {
  const { wide, deep } = FRONT9_widow(FRONT9_art(16));
  assert.ok(wide >= FRONT9_WIDOW && deep >= 3.5, `はば ${wide}・深さ ${deep}`);
});

test('F49｜検査が効いている FRONT9 M字: せまい でっぱり（直す前の はば）は 出る', () => {
  const was = FRONT9_free(FRONT9_art(17), (shapes) => [...shapes.slice(0, 3), FRONT9_paper('M26 14 L27.2 43.6 C27.7 38.6 29.6 33.4 34.2 30.4 C36.6 28.6 38.4 27.6 40 28 C42.4 28.8 43 31.4 46.4 31.8 L53.6 31.8 C57 31.4 57.6 28.8 60 28 C61.6 27.6 63.4 28.6 65.8 30.4 C70.4 33.4 72.3 38.6 72.8 43.6 L74 14 Z')]);
  assert.ok(FRONT9_widow(was).wide < FRONT9_WIDOW - 0.4, `${FRONT9_widow(was).wide}`);
});

/** ソフトモヒカン: 頭の 右の 外の線（高さ 14〜40）で、はなれた 2 点を むすぶ線より 内へ 入る 深さ。測った数: 直す前 0.44（こめかみの 上の くびれ）→ 今 0.13 */
const FRONT9_waist = (art) => {
  const p = paint(art, FRONT9_RES);
  const edge = Array.from({ length: 26 * FRONT9_RES }, (_, i) => { let x = p.size - 1; while (x > 0 && !FRONT9_isHair(p.keys[p.top[(14 * FRONT9_RES + i) * p.size + x]])) x--; return x / FRONT9_RES; });
  let most = 0;
  for (let i = 0; i < edge.length; i++) for (let j = i + 2 * FRONT9_RES; j < edge.length; j += 2) most = Math.max(most, (edge[i] + edge[j]) / 2 - edge[(i + j) >> 1]);
  return most;
};
const FRONT9_WAIST = 0.25;
test('F8｜FRONT9 ソフトモヒカン: こめかみから 頭の上の 毛先まで、外の線は くびれない 1 本の ゆるい線（ふたの ように 段に ならない）', () => {
  const n = FRONT9_waist(FRONT9_art(30));
  assert.ok(n <= FRONT9_WAIST, `${n}`);
});

test('F8｜検査が効いている FRONT9 ソフトモヒカン: こめかみの上で 内へ 入って また 張る 線は 出る', () => {
  const art = FRONT9_art(30);
  const lump = { ...art, groups: art.groups.map((g) => (g.key === 'hairFront' ? { ...g, shapes: [...g.shapes, FRONT9_paper('M50 24 L69 23.4 C71.6 24.8 71.6 27.4 69.4 29.6 L50 32 Z')] } : g)) };
  assert.ok(FRONT9_waist(lump) > FRONT9_WAIST * 1.6, `${FRONT9_waist(lump)}`);
});

/** 左右の はし: いちばん外の 毛束と 横の髪の 間の 切れこみの 深さ（肌の とがりの 高さ）。測った数（直す前 → 今）: シースルー 9.6・8.4 → 2.5・2.0／（いまの シースルーは、はしの すき間を わざと 広く 開ける。とがりで ない ことは FRONT10 の 両はしの はばで 見る）／ギザギザ 7.0・8.9 → 4.4・2.5／顔まわり 6.9・6.1 → 1.9・1.1／ツイスト 6.9・7.8 → 3.0・2.0 */
const FRONT9_EDGE = 5;
const FRONT9_corners = (art) => { const tips = FRONT9_tips(art); return [tips[0].up, tips.at(-1).down]; };
test('F60｜FRONT9 はし: ギザギザ・顔まわり・ツイストパーマの 両はしの束は 横の髪に 重なって 終わる（束と 横の髪の 間に 肌の とがりが 上へ のびない）。輪郭 3 種・かぶり物 なし/カチューシャ/リボン', () => {
  for (const front of [19, 33, 34]) for (const shape of [0, 3, 4]) for (const hat of [0, 7, 8]) {
    const deep = FRONT9_corners(FRONT9_art(front, { shape, hat }));
    assert.ok(Math.max(...deep) <= FRONT9_EDGE, `${FRONT_NAMES[front]} × 輪郭 ${shape} × ${HAT_NAMES[hat]}: ${FRONT9_say(deep)}`);
  }
});

test('F60｜検査が効いている FRONT9 はし: はしの束が 横の髪の 手前で 終わる 毛先（直す前の シースルー）は 出る', () => {
  const was = FRONT9_free(FRONT9_art(19), (shapes) => [...shapes.slice(0, 3), FRONT9_paper(FRONT9_OLD_SHEER)]);
  assert.ok(Math.max(...FRONT9_corners(was)) > FRONT9_EDGE * 1.3, FRONT9_say(FRONT9_corners(was)));
});
