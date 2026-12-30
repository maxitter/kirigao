// 役割: こめかみのすぐ下の肌・姫カットの板の内のふち
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-join-cheek.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { CHEEK_TURN_SKIN } from './lib/hairInner.mjs';
import { swapJoin } from './lib/hairSeat.mjs';
import { tagged } from './lib/hairTags.mjs';

// ───────── つなぎ②（再点検 12 回目）: 短い うしろ髪（ショートボブ・ウルフ）の こめかみの下の ふくらみ ─────────
/**
 * つなぎ②: こめかみ（枠の高さ 40）から ほお（54）までの 肌の 右のふちが、こめかみの 位置から「下へ 1 で 外へ 0.09」の線より 外へ ふくらむ 大きさ。
 *   つなぎの 内の線は こめかみでは 顔のふちの 2 ほど 内がわ。ほおを おおう紙が 無いと、すぐ下で 顔のふちまで 開いて、目の横が くびれ ほおが 張って見える（直す前: 0.5〜1.1）。
 *   見る組: 毛先の 手前までに 紙が おさまる、ほおの細い 輪郭（TEMPLE2_SHAPES）。ほおの広い 輪郭は、毛先が ほおに 沿って 内へ 入る形（その髪型の形）なので 見ない
 */
const TEMPLE2_BOX = { x: 58, y: 36, span: 28 };
const TEMPLE2_RES = 32;
const TEMPLE2_ROWS = [40, 54];
const TEMPLE2_BULGE_MAX = 0.3;
const TEMPLE2_SHAPES = [0, 1, 2, 6];
/** こめかみの 肌が 見える 前髪（前髪なし ＝ オールバックで 描く・とかし上げる前髪）。前髪が こめかみを おおう組は、肌の ふちが こめかみに 無いので 測れない */
const TEMPLE2_FRONTS = [0, ...tagged('front', 'combed')];
const templeOut = (art) => {
  const p = paint(art, TEMPLE2_RES, TEMPLE2_BOX);
  const size = TEMPLE2_BOX.span * TEMPLE2_RES;
  const edge = (y) => { const row = Math.round((y - TEMPLE2_BOX.y) * TEMPLE2_RES); let x = 0; while (x < size && CHEEK_TURN_SKIN.includes(p.keys[p.top[row * size + x]])) x++; return x / TEMPLE2_RES; };
  const x0 = edge(TEMPLE2_ROWS[0]);
  let worst = 0;
  for (let y = TEMPLE2_ROWS[0]; y <= TEMPLE2_ROWS[1]; y += 0.25) worst = Math.max(worst, edge(y) - x0 - 0.09 * (y - TEMPLE2_ROWS[0]));
  return Math.round(worst * 100) / 100;
};
test('F63｜つなぎ②: ショートボブ・ウルフ × ほおの細い輪郭で、こめかみの すぐ下の 肌が 外へ ふくらまない（目の横が くびれない。前髪なし・とかし上げる前髪 × 2・20 × まる・たまご・ほっそり・逆三角）', () => {
  const bad = [];
  for (const back of [2, 20]) for (const shape of TEMPLE2_SHAPES) for (const front of TEMPLE2_FRONTS) {
    const n = templeOut(faceArt({ ...BASE, front, back, shape }));
    if (n > TEMPLE2_BULGE_MAX) bad.push(`${JSON.stringify({ front, back, shape })}: ${n}`);
  }
  assert.deepEqual(bad, []);
});

test('F63｜検査が効いている つなぎ②: ほおを おおう紙を 外すと 出る。戻すと 消える', () => {
  /** ほおを おおう紙（ふちどりの線の 無い紙）を 外す */
  const bare = (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairFrontFree' ? { ...g, shapes: g.shapes.filter((sh) => !(sh.w < 0.4)) } : g)) });
  for (const back of [2, 20]) {
    const art = faceArt({ ...BASE, front: 0, back, shape: 0 });
    const [was, now] = [templeOut(bare(art)), templeOut(art)];
    assert.ok(was > TEMPLE2_BULGE_MAX * 1.5, `うしろ髪 ${back}（紙を 外した形）: ${was}`);
    assert.ok(now <= TEMPLE2_BULGE_MAX, `うしろ髪 ${back}（今の形）: ${now}`);
  }
});

// ───────── つなぎ③（再点検 12 回目）: 姫カット × 前髪なし・とかし上げる前髪 の 板の 内のふち ─────────
/**
 * つなぎ③: 板の 内のふち（肌の 右のふち）の、こめかみ（枠の高さ 44）から 切り口の 手前（60）までの 折れ（度）。
 *   高さ 2 の 前と 後ろの 線の 向きの 差の いちばん 大きい物。内のふちを 途中で 2 本 つなぐと、斜めの線 → たての線 の 折れ（6 度）が 残る。
 *   見る輪郭: 切り口まで 板の ふちが 見える、ほおの広い 輪郭（PLANK_SHAPES）。ほおの細い 輪郭は、この高さで 顔のふちへ 乗りかえる（plankCover。うしろ髪 の 決まりが 見る）
 */
const PLANK_ROWS = [44, 60];
const PLANK_TURN_MAX = 3.5;
const PLANK_SHAPES = [3, 4, 5, 7, 8, 9];
const plankTurn = (art) => {
  const p = paint(art, TEMPLE2_RES, TEMPLE2_BOX);
  const size = TEMPLE2_BOX.span * TEMPLE2_RES;
  const edge = (y) => { const row = Math.round((y - TEMPLE2_BOX.y) * TEMPLE2_RES); let x = 0; while (x < size && CHEEK_TURN_SKIN.includes(p.keys[p.top[row * size + x]])) x++; return x / TEMPLE2_RES; };
  let worst = 0;
  for (let y = PLANK_ROWS[0]; y <= PLANK_ROWS[1]; y += 0.25) {
    const [a, b] = [(edge(y) - edge(y - 2)) / 2, (edge(y + 2) - edge(y)) / 2];
    worst = Math.max(worst, (Math.abs(Math.atan(b) - Math.atan(a)) * 180) / Math.PI);
  }
  return Math.round(worst * 10) / 10;
};
test('F72｜つなぎ③: 姫カット × 前髪なし・とかし上げる前髪 の 板の 内のふちは、こめかみから 切り口の 手前まで 1 本の 曲線（途中に 折れが 無い。ほおの広い 輪郭）', () => {
  const bad = [];
  for (const shape of PLANK_SHAPES) for (const front of TEMPLE2_FRONTS) {
    const n = plankTurn(faceArt({ ...BASE, front, back: 23, shape }));
    if (n > PLANK_TURN_MAX) bad.push(`${JSON.stringify({ front, shape })}: ${n}`);
  }
  assert.deepEqual(bad, []);
});

test('F72｜検査が効いている つなぎ③: 内のふちを 途中（71.9, 56）で 2 本 つないだ 板（直す前の形）は 出る。1 本の 曲線は 通る', () => {
  // 反例は、ここで作った 変わらない形で組む（髪の座標。右がわ）
  const plank = (inner) => `M79.2 36 L79.2 43 C79.2 51 79 59 77.8 66 L77.6 67.2 L71.7 67.2 ${inner} C73 41 76 36.4 78.6 30.8 Z`;
  const art = faceArt({ ...BASE, front: 0, back: 23, shape: 4 });
  const [was, now] = [plankTurn(swapJoin(art, plank('C71.7 62 71.8 59 71.9 56 C71.7 53.4 71.1 49 70.8 44'))), plankTurn(swapJoin(art, plank('C71.95 60 71.65 51 70.8 44')))];
  assert.ok(was > PLANK_TURN_MAX * 1.5, `2 本 つないだ形: ${was}`);
  assert.ok(now <= PLANK_TURN_MAX, `1 本の 曲線: ${now}`);
});
