// 役割: おろした髪のふち・つなぎの紙・ゆる巻きとアフロのふち
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-hem.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACK_NAMES, back as backOf, coversEars } from '../../src/core/hairBack.ts';
import { every, paper } from './lib/hairBase.mjs';
import { D, H, HEAD_EDGE, areaOf, inside, joinOf, loopsOf, rightAt } from './lib/hairLoops.mjs';

const lowOfPath = (d) => Math.max(...loopsOf(d).flat().map((p) => p[1]));
/** 頭の丸みは 高さ 43 で まっすぐ下を向く。横の髪は、そこから 同じ向きで 出て（7 度まで）、頭の線の 外へは はみ出さずに 始まる */
const rimFlaws = (overs) => {
  const edge = (y) => Math.max(...overs.map((s) => rightAt(s.d, y)));
  const turn = (Math.atan2(edge(45) - edge(43.2), 1.8) * 180) / Math.PI;
  const out = Math.max(...[36, 38, 40, 42].map((y) => edge(y) - rightAt(HEAD_EDGE, y)));
  return [Math.abs(turn) > 7 && `折れる ${turn.toFixed(1)} 度`, out > 0.12 && `頭の外へ ${out.toFixed(2)}`].filter(Boolean);
};
const LOOSE = every('back').filter((k) => k && coversEars(k));
/** 横へ おろした髪の紙（ハーフツインの 結んだ束・ゴムは のぞく） */
const sidesOf = (k) => (k === 32 ? backOf(k, H, D).over.slice(0, 2) : backOf(k, H, D).over);
test('F125｜うしろ髪 28: おろした髪は、頭の丸みと 同じ向きで 始まる（頭の横に「く」の字・段が 出ない）', () => {
  for (const k of LOOSE) assert.deepEqual(rimFlaws(sidesOf(k)), [], BACK_NAMES[k]);
  assert.match(rimFlaws([paper('M77.2 33 C78.6 36.4 79.3 40 79.5 44 C81.6 56 81.4 69 76.2 76.8 L60 76 L60 44 Z')]).join(), /頭の外へ/, '反例: 頭の線より 外から 始まる');
  assert.match(rimFlaws([paper('M77.2 33 C78.6 36.4 79.2 40 79.2 43 L85 56 L60 76 L60 44 Z')]).join(), /折れる/, '反例: 「く」の字');
});

/** 同じ ふちの紙を 何枚も 重ねると、影だけが 重なって 右に 濃い帯が 出る。頭の横（高さ 40〜50）で、いちばん外のふちから 0.4 以内に ふちのある 横の髪の紙の数 */
const stacked = (overs) => Math.max(...[40, 43, 46, 50].map((y) => { const xs = overs.map((s) => rightAt(s.d, y)); return xs.filter((x) => x > Math.max(...xs) - 0.4).length; }));
/** 奥の面が 手前の横の髪の 外へ のぞく 幅（頭の下〜奥の面の すその 少し上） */
const peeks = (behind, overs) => {
  const end = Math.min(74, lowOfPath(behind.d) - 5, ...overs.slice(-1).map((s) => lowOfPath(s.d) - 5));
  let most = -Infinity;
  for (let y = 44; y < end; y += 1) most = Math.max(most, rightAt(behind.d, y) - Math.max(...overs.map((s) => rightAt(s.d, y))));
  return most;
};
test('F126｜うしろ髪 29: おろした髪の ふちに 濃いすじを 出さない（同じ ふちの紙を 重ねない・奥の面を 外へ のぞかせない）', () => {
  for (const k of LOOSE) {
    const [{ behind }, over] = [backOf(k, H, D), sidesOf(k)];
    assert.equal(stacked(over), 1, `${BACK_NAMES[k]}: 同じ ふちの紙が 重なる`);
    // 姫カットは 短い 横の髪の 外に、長い うしろ髪が 見える 髪型
    if (k !== 23) assert.ok(peeks(behind[0], over) < 0.3, `${BACK_NAMES[k]}: 奥の面が ${peeks(behind[0], over).toFixed(2)} のぞく`);
  }
  const edge = (x) => paper(`M77.2 33 C78.6 36.4 79.2 40 79.2 43 L${x} 76 L60 76 L60 33 Z`);
  assert.equal(stacked([edge(79.4), edge(79.4), edge(79.4)]), 3, '反例: 3枚 重ね');
  assert.ok(peeks(edge(80.6), [edge(79.4)]) > 0.3 * 1.5, '反例: 奥の面が 外へ');
});

/** つなぎの紙の ふちと 横の髪の ふちの 差（高さ 44〜50） */
const gapOf = (join, overs) => Math.max(...[44, 46, 48, 50].map((y) => Math.abs(rightAt(join.d, y) - Math.max(...overs.map((s) => rightAt(s.d, y))))));
/** つなぎの紙が、横の髪からも 顔からも はみ出して、すそに 小さな先を 作る 面積 */
const tipOf = (join, overs) => {
  const [j, o] = [loopsOf(join.d), overs.flatMap((s) => [loopsOf(s.d)])];
  return areaOf((x, y) => x > 72.6 && inside(j, x, y) && !o.some((loops) => inside(loops, x, y)), [58, 74]);
};
test('F126｜うしろ髪 30: つなぎの紙は、横の髪と 同じ ふちで 下り、すそに 小さな先を 作らない（影のすじ・欠け・余分な毛先を 出さない）', () => {
  for (const k of LOOSE) {
    const own = sidesOf(k);
    // ソバージュは 細かい波（0.9）の 谷に 合わせる。姫カットの つなぎは ほおの手前へ 下ろす 四角い板（すそは 前髪のテストが 見る）
    assert.ok(gapOf(joinOf(k), own) < (k === 35 ? 1.3 : 0.25), `${BACK_NAMES[k]}: ふちの差 ${gapOf(joinOf(k), own).toFixed(2)}`);
    if (k !== 23) assert.ok(tipOf(joinOf(k), own) < 0.5, `${BACK_NAMES[k]}: はみ出し ${tipOf(joinOf(k), own).toFixed(2)}`);
  }
  const over = [paper('M77.2 33 C78.6 36.4 79.2 40 79.2 43 L81.4 62 L82.2 75 C78.2 73.6 75 70 73.2 64.6 C71.6 59 70.2 51 70 43 Z')];
  const bad = paper('M79.2 36 L79.2 43 C81.2 51 81.6 57 81.4 62 C80.6 64.6 77.4 68.6 74.6 71.6 C73.4 67 72.4 61 71.9 56 Z');
  assert.ok(tipOf(bad, over) > 0.5 * 1.3, `反例: 余分な先 ${tipOf(bad, over).toFixed(2)}`);
  assert.ok(gapOf(bad, over) > 0.25 * 1.3, `反例: ふちの差 ${gapOf(bad, over).toFixed(2)}`);
});

/** 内を向く 毛先の、下がわ（外がわ）の ふちの 立ち上がり（度）: いちばん低い点から、同じ高さより上で 4 はなれた、いちばん右の ふちの点まで。0 に近いほど、底が 平らな かかとの形 */
const rise = (d) => {
  const right = loopsOf(d).flat().filter((p) => p[0] > 50);
  const [tx, ty] = right.reduce((a, b) => (b[1] > a[1] ? b : a));
  return Math.min(...right.filter(([x, y]) => x > tx && Math.hypot(x - tx, y - ty) > 3 && Math.hypot(x - tx, y - ty) < 5).map(([x, y]) => (Math.atan2(ty - y, x - tx) * 180) / Math.PI));
};
test('F116｜うしろ髪 33: ゆる巻きの 内の束は、先まで 細くなる（かかとの形・平らな切り口に しない）', () => {
  const { d } = backOf(9, H, D).over[0];
  assert.ok(rise(d) > 27, `${rise(d).toFixed(0)} 度`);
  const bad = 'M66 60 L74.8 60 C75.6 72 75.6 78 73.6 80.4 C72.6 82.6 71 84.6 68.4 85 L65.6 85.2 C67.4 82.6 68.6 80 68.6 77.8 Z';
  assert.ok(rise(bad) < 27 * 0.8, `反例: かかと ${rise(bad).toFixed(0)} 度`);
});

/** 山の連なりの、いちばん長い 山の弦 */
const longHill = (d) => { let [px, py] = [0, 0]; let most = 0; for (const [, cmd, nums] of d.matchAll(/([MLA])([^MLAZ]*)/g)) { const v = nums.trim().split(/[ ,]+/).map(Number); const [x, y] = v.slice(-2); if (cmd === 'A') most = Math.max(most, Math.hypot(x - px, y - py)); [px, py] = [x, y]; } return most; };
test('F122｜うしろ髪 34: アフロの 細かい山は、耳のうしろまで 続く（下のはしだけ なめらかな線に しない）', () => {
  for (const s of backOf(18, H, D).behind) assert.ok(longHill(s.d) < 13, `${longHill(s.d).toFixed(1)}`);
  assert.ok(longHill('M30.4 54.8 A20 20 0 0 1 13.9 49.3 A6 6 0 0 1 12 41 L69.6 54.8 Z') > 13 * 1.2, '反例: 終わりの山が 大きい');
});
