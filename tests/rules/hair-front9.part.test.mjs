// 役割: 前髪の見え方（シースルー・つんつん・顔まわり・ながし前髪・ベリーショート）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front9.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { every } from './lib/hairBase.mjs';
import { FRONT9_OLD_SHEER, FRONT9_RES, FRONT9_apart, FRONT9_art, FRONT9_free, FRONT9_hem, FRONT9_isHair, FRONT9_paper, FRONT9_say, FRONT9_tips } from './lib/hairFront9.mjs';

/** 高さ y（枠の座標）の 1 行で、want に 合う 画素の つながり [左, 右] の列 */
const FRONT9_runs = (p, y, want, from, to) => {
  const out = [];
  let start = -1;
  for (let x = from * FRONT9_RES; x <= to * FRONT9_RES; x++) {
    const on = x < to * FRONT9_RES && want(p.keys[p.top[Math.round(y * FRONT9_RES) * p.size + x]]);
    if (on && start < 0) start = x;
    if (!on && start >= 0) { out.push([start / FRONT9_RES, x / FRONT9_RES]); start = -1; }
  }
  return out;
};
/**
 * シースルー: 額の すき間は、前髪の 高さ（頭の てっぺん〜いちばん下の 毛先）の 半分より 上まで たてに 開く・束 5〜7 本ぶん（4〜8 本。細い束の 形は 末尾の FRONT10）・はばは 不ぞろい・上のはしは 1 本の弧に ならばない。
 *   束は はばが あまり変わらない 帯（先の 近くの はば ÷ 根もとの 近くの はば。三角・牙だと 小さく なる）
 *   測った数（直す前 → 今）: 高さの半分の すき間 0 本 → 3 本 → 4 本（1.1〜3.4。はしの 2 本は 少し 下から 開く）／はばの比 測れない（根もとが つながる）→ 0.76〜0.84 → 0.59〜0.73（下の 3 分の 1 で すぼまる 細い束。三角の 牙は 0.4 まで）／上のはしの 高さの 差 → 3.0 → 4.6
 */
const FRONT9_SHEER = { gap: 0.4, uneven: 1.5, keep: 0.55, tops: 1.5 };
const FRONT9_sheer = (art) => {
  const p = paint(art, FRONT9_RES);
  const tips = FRONT9_tips(art);
  const low = Math.max(...tips.map((t) => t.y));
  let top = 0;
  while (!FRONT9_isHair(p.keys[p.top[top * p.size + 50 * FRONT9_RES]])) top++;
  top /= FRONT9_RES;
  const at = (k) => top + (low - top) * k;
  const gaps = FRONT9_runs(p, at(0.5), (key) => key === 'head', 32, 68).map(([a, b]) => b - a).filter((w) => w >= FRONT9_SHEER.gap);
  const bands = (k) => FRONT9_runs(p, at(k), FRONT9_isHair, 33, 67).filter(([a, b]) => a > 33 && b < 67);
  // 上の はばと 下の はばを、同じ束（まん中が 重なる物）どうしで 比べる
  const keep = bands(0.6).map(([a, b]) => { const same = bands(0.8).find(([c, d]) => (c + d) / 2 > a && (c + d) / 2 < b); return same ? (same[1] - same[0]) / (b - a) : 0; });
  const tops = tips.slice(1).map((t) => t.y - t.up);
  return { gaps, keep, tops: Math.max(...tops) - Math.min(...tops) };
};
const FRONT9_sheerFault = ({ gaps, keep, tops }) => {
  if (gaps.length < 4 || gaps.length > 8) return `すき間 ${gaps.length} 本`;
  if (Math.max(...gaps) < Math.min(...gaps) * FRONT9_SHEER.uneven) return `すき間の はばが そろう ${FRONT9_say(gaps)}`;
  if (tops < FRONT9_SHEER.tops) return `すき間の 上のはしが 1 本の弧 ${tops}`;
  return keep.length < 3 || Math.min(...keep) < FRONT9_SHEER.keep ? `束の 先が 細い ${FRONT9_say(keep)}` : '';
};
test('F21・F22｜FRONT9 シースルー: 額の すき間は 4 本 以上・前髪の 高さの 半分より 上まで たてに 開き・はばと 上のはしが 不ぞろい。束は 三角でなく、はばが あまり変わらない 帯', () => {
  for (const more of [{}, { back: 3 }, { back: 6, shape: 4 }]) {
    const seen = FRONT9_sheer(FRONT9_art(12, more));
    assert.equal(FRONT9_sheerFault(seen), '', FRONT9_say(seen));
  }
});

test('F21・F22｜検査が効いている FRONT9 シースルー: 下だけで 分かれる 三角の束（直す前の形）・根もとまで 開いた 三角・同じ はばで 同じ高さから 開く くしの歯は 出る', () => {
  const say = (...paths) => FRONT9_sheerFault(FRONT9_sheer(FRONT9_free(FRONT9_art(17), (shapes) => [...shapes.slice(0, 3), ...paths.map(FRONT9_paper)])));
  assert.match(say(FRONT9_OLD_SHEER), /すき間 0 本/);
  const row = (one) => [31, 39, 47, 55, 63].map(one);
  assert.match(say(...row((x, i) => `M${x} 20 L${x + 7.6} 20 L${x + 7} ${23 + (i % 2) * 2.4} L${x + 3.6 + (i % 3) * 0.6} 46 L${x + 0.3} ${23 + ((i + 1) % 2) * 2.4} Z`)), /先が 細い|はばが そろう/);
  assert.match(say(...row((x) => `M${x} 20 L${x + 8} 20 L${x + 8} 26 L${x + 7} 26 L${x + 6.6} 46 L${x + 1.4} 46 L${x + 1} 26 L${x} 26 Z`)), /そろう|1 本の弧/);
});

/** つんつん: 額の 肌の中に ある 髪色の かたまりの 高さ（左右とも 肌に はさまれた 髪が ある 行の 数。生えぎわより 下） */
const FRONT9_stray = (art) => {
  const p = paint(art, FRONT9_RES);
  let rows = 0;
  for (let y = 20 * FRONT9_RES; y < 44 * FRONT9_RES; y++) if (FRONT9_runs(p, y / FRONT9_RES, FRONT9_isHair, 32, 68).some(([a, b]) => a > 32 && b < 68)) rows++;
  return rows / FRONT9_RES;
};
test('F38｜FRONT9 つんつん: 生えぎわより 下の 額に、髪色の かたまりが 1 つも 無い。うしろ髪 3 種 × 輪郭の全部', () => {
  for (const back of [0, 3, 6]) for (const shape of every('shape')) assert.equal(FRONT9_stray(FRONT9_art(14, { back, shape })), 0, `うしろ髪 ${back} × 輪郭 ${shape}`);
});

test('F38｜検査が効いている FRONT9 つんつん: 額へ 垂れる 細い 1 本（直す前の形）は 出る', () => {
  const was = FRONT9_free(FRONT9_art(14), (shapes) => [...shapes, FRONT9_paper('M50.2 30.81 C50.1 33.4 49 36.6 46.4 39 C47.9 36 48.6 30.6 42 31.5 L44 28 L50 28 Z')]);
  assert.ok(FRONT9_stray(was) > 4, `${FRONT9_stray(was)}`);
});

/**
 * ながし前髪 と ななめ分け: タイル（顔の全体）で 見分けられる（髪の面の ちがい）。ながしは 右はしが まゆより 下まで 下りて 横の髪へ つづく・ななめ分けは まゆの 上で 終わる。
 *   測った数（直す前 → 今）: ちがう 面積 146 → 186〜188／右はし（x 68）の 高さ ながし 41.3 → 44.4・ななめ分け 36.5
 */
const FRONT9_TILE = [8, 0, 92, 77];
const [FRONT9_TILE_MIN, FRONT9_SLANT_MIN, FRONT9_LOW, FRONT9_BROW] = [168, 50, 43, 38.5];
test('F54｜FRONT9 ながし前髪: ななめ分け と タイルで 見分けられる（髪の面が ちがう・右はしは まゆより 下まで 下りる。ななめ分けは まゆの 上）。うしろ髪 3 種', () => {
  for (const back of [0, 3, 6]) {
    const [short, long] = [6, 21].map((front) => FRONT9_art(front, { back }));
    const n = FRONT9_apart(short, long, FRONT9_TILE);
    assert.ok(n >= FRONT9_TILE_MIN, `うしろ髪 ${back}: ${n}`);
    const [a, b] = [short, long].map((art) => FRONT9_hem(art)[68 * FRONT9_RES]);
    assert.ok(a < FRONT9_BROW && b > FRONT9_LOW, `うしろ髪 ${back}: 右はしの 高さ ${a}・${b}`);
    // アシメ（急な 下がり）とも 同じ線に ならない
    const m = FRONT9_apart(FRONT9_art(20, { back }), long, FRONT9_TILE);
    assert.ok(m >= FRONT9_SLANT_MIN, `うしろ髪 ${back}: アシメとの ちがい ${m}`);
  }
});

test('F54｜検査が効いている FRONT9 ながし前髪: まゆの 高さで 横の髪に あたって 終わる 弧（直す前の形）は、右はしが 高い', () => {
  const was = FRONT9_free(FRONT9_art(6), (shapes) => [...shapes, FRONT9_paper('M50 22 L50 41 C56 43.4 61 45 67 45.4 L72 45.8 L74 22 Z')]);
  assert.ok(FRONT9_hem(was)[68 * FRONT9_RES] < FRONT9_LOW - 1);
  // 同じ 2 枚なら ちがいは 0
  assert.equal(FRONT9_apart(FRONT9_art(6), FRONT9_art(6), FRONT9_TILE), 0);
});

/** ベリーショート: 額の 毛束は 太い 3 つ・切れこみは はっきり・両わきの角まで 続く。測った数（直す前 → 今）: 切れこみの 深さ 1.5〜4.0 → 6.3〜7.5／いちばん左の 先 39.9 → 38.5・いちばん右の 先 58.4 → 65.6 */
const FRONT9_shortFault = (tips) => {
  if (tips.length !== 3) return `毛束 ${tips.length}`;
  const steps = [Math.min(tips[0].down, tips[1].up), Math.min(tips[1].down, tips[2].up)];
  if (Math.min(...steps) < 5) return `段が 浅い ${FRONT9_say(steps)}`;
  return tips[2].x < 62 || tips[0].x > 40 ? `片がわで 終わる ${tips[0].x}〜${tips[2].x}` : '';
};
test('F16｜FRONT9 ベリーショート: 額の 毛先は 太い 毛束 3 つ・切れこみは はっきり 見える 深さ・両わきの角まで 続く（まん中に 浅い 線が 並ぶ、切りそこねに 見えない）', () => {
  assert.equal(FRONT9_shortFault(FRONT9_tips(FRONT9_art(26))), '');
});

test('F16｜検査が効いている FRONT9 ベリーショート: まん中に 浅い 毛先が 3 つ（直す前の形）は 出る', () => {
  const was = FRONT9_free(FRONT9_art(26), (shapes) => [...shapes.slice(0, 3), FRONT9_paper('M28 14 L30 36 L36 32.6 L40 33.8 L42.8 31.2 L51 34.2 L53.2 30.8 L58.4 33 L60 31.8 L70 36 L72 14 Z')]);
  assert.match(FRONT9_shortFault(FRONT9_tips(was)), /浅い/);
});
