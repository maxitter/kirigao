// 役割: かぶり物の下の前髪は「しまう」か「見せる」かのどちらか（決まり A）・巻いた髪をしまった形
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-tuck.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { ACROSS, BAND, COVERS, CROWN, DUST, HAIRBAND, SWEPT, browFault, browOf, sideFault, trimFaults } from '../../src/audit/hatRules.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt, tuckOf } from '../../src/core/draw.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { RES, every } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';
import { tucksOf, untucked } from './lib/hairUntuck.mjs';
import { SEEN, box, label, plus, sampleOf, wornBy } from './lib/hairWorn.mjs';

test('F189・F191｜帽×髪⑤（決まり A）前髪の上を かくす かぶり物の下で、前髪は「しまう」か「見せる」の どちらかだけ（切れはし・細い帯・片方だけの はしが 無い）。どちらも ある', () => {
  const bad = [];
  let [shown, hidden] = [0, 0];
  for (const [back, shape] of SEEN) for (const hat of COVERS) for (const front of every('front').slice(1)) {
    const b = browOf(wornBy(hat, front, back, shape));
    const why = browFault(front, b);
    if (why) bad.push(`${label(hat, front, back, shape)}: ${why}`);
    if (b.area >= DUST) shown++; else hidden++;
  }
  assert.deepEqual(bad, []);
  assert.ok(shown >= 100 && hidden >= 800, `見せる ${shown}・しまう ${hidden}`);
});

test('F189・F191｜検査が効いている 帽×髪⑤: しまった絵の ふちの下に、2つの切れはし・細い帯・短い束・片方だけの束を 足すと 出る。厚い前髪を足しても 出ない', () => {
  const art = wornBy(2, 1, 0, 0);
  const say = (d, front) => browFault(front, browOf(plus(art, 'hairFrontFree', d)));
  const [cut, sweep] = [ACROSS[1], SWEPT[0]];
  assert.equal(browFault(cut, browOf(art)), null, 'しまった絵');
  assert.match(say(`${box(34, 30, 10, 22)} ${box(56, 30, 10, 22)}`, cut) ?? '', /はなれた 切れはし/);
  assert.match(say(box(30, 30, 40, 13), cut) ?? '', /高さ/);
  assert.match(say(box(46, 30, 6, 22), sweep) ?? '', /ふちに 付く長さ/);
  assert.match(say(box(51, 30, 19, 22), cut) ?? '', /片方だけの はば/);
  assert.equal(say(box(51, 30, 19, 22), sweep), null, '流した前髪は 片がわだけでよい');
  assert.equal(say(box(30, 30, 40, 22), cut), null, '厚い前髪');
});

test('F198｜帽×髪⑦（決まり B）巻いた髪を しまった 横の巻き毛は、1つの かたまりで、かぶり物の はしより 外へ 出ない（深くかぶる帽子など 12 種 × 輪郭 3 種）', () => {
  const bad = [];
  for (const hat of COVERS) for (const shape of [0, 4, 2]) {
    const p = paint(wornBy(hat, 18, 0, shape), RES);
    const at = (x, y) => p.keys[p.top[y * p.size + x]];
    let [edge, out] = [0, 0];
    for (let y = 0; y < p.size; y++) for (let x = p.size / 2; x < p.size; x++) if (at(x, y) === 'hat') edge = Math.max(edge, x);
    const rows = [];
    for (let y = 0; y < 56 * RES; y++) {
      let n = 0;
      for (let x = Math.round(70 * RES); x < p.size; x++) if (at(x, y) === 'hairFront') { n++; out = Math.max(out, x); }
      rows.push(n);
    }
    const last = rows.findLastIndex((n) => n > 0);
    const first = rows.slice(0, last).lastIndexOf(0) + 1;
    if (out > edge) bad.push(`${HAT_NAMES[hat]} 輪郭 ${shape}: はしより 外 ${((out - edge) / RES).toFixed(1)}`);
    if ((last - first) / RES < 6) bad.push(`${HAT_NAMES[hat]} 輪郭 ${shape}: ちぎれた かたまり 高さ ${((last - first) / RES).toFixed(1)}`);
  }
  assert.deepEqual(bad, []);
});

/**
 * 王冠・ヘアバンドの 下のふちから 見える 前髪が、短い 歯だけの 列に 見えるか: 額の まん中（枠の x 34〜66）で、縦の線ごとの 見える 高さの まん中の 値が TEETH_TALL より 小さい
 *   （ふちに 小さい 三角が 並ぶと、かぶり物の ふち飾りに 見える）。歯は 2 つ以上。見るのは 毛先が ぎざぎざの 前髪（TOOTHED）。測った数: ベリーショート × ヘアバンド 6.9・× 王冠 7.3／2 つ以上の 歯が ある ほかの前髪は 11 以上
 */
const TEETH_TALL = 9;
/** 毛先が ぎざぎざの 前髪（みじかい・シースルー・ギザギザ・ベリーショート・顔まわり・ツイストパーマ） */
const TOOTHED = tagged('front', 'tufted');
const teethOf = (art) => {
  const p = paint(art, RES);
  const at = (x, y) => p.keys[p.top[y * p.size + x]] ?? '';
  const tall = [];
  for (let x = 34 * RES; x <= 66 * RES; x++) {
    let y = 45 * RES;
    while (y > 0 && at(x, y) !== 'hat') y--;
    let n = 0;
    while (at(x, y + 1 + n).startsWith('hairF')) n++;
    tall.push(n / RES);
  }
  // 歯の 数 ＝ のびてから 1 以上 もどる 所
  let [tips, high, low, down] = [0, tall[0], tall[0], true];
  for (const v of tall) {
    if (!down) { high = Math.max(high, v); if (v <= high - 1) { tips++; [down, low] = [true, v]; } }
    else { low = Math.min(low, v); if (v >= low + 0.25) [down, high] = [false, v]; }
  }
  tall.sort((a, b) => a - b);
  return tips >= 2 && tall[0] > 0 && tall[tall.length >> 1] < TEETH_TALL;
};
test('F191｜検査が効いている 帽×髪⑨: 帯の下の 短い 歯の列は 出る。長い 歯・板は 出ない', () => {
  const bare = paint(wornBy(CROWN, 0, 0, 0), RES);
  let rim = 56 * RES;
  while (bare.keys[bare.top[rim * bare.size + 50 * RES]] !== 'hat') rim--;
  rim /= RES;
  const comb = (long) => plus(wornBy(CROWN, 0, 0, 0), 'hairFrontFree', `M28 10 ${[0, 1, 2, 3, 4, 5].map((i) => `L${31 + i * 8} ${rim + long} L${35 + i * 8} ${rim + 2}`).join(' ')} L76 10 Z`);
  assert.ok(teethOf(comb(8)));
  assert.ok(!teethOf(comb(24)));
  assert.ok(!teethOf(plus(wornBy(CROWN, 0, 0, 0), 'hairFrontFree', box(28, 10, 44, rim - 5))));
});

test('F191｜検査が効いている 帽×髪⑨: 決まりが おさめると決めた組を、おさめずに描くと、どの かぶり物でも 決まり A〜C・歯の列の どれかを破る組がある', () => {
  // おさめなくても 破れない組は あってよい（決まりは、いちばん安全な側に 倒す）。かぶり物ごとに 1 組も 破れなければ、検査か 決まりの どちらかが 要らない
  const breaks = (hat, front) => SEEN.some(([back, shape]) => {
    const art = untucked({ hat, front, back, shape });
    return trimFaults(art, hat).length > 0 || ([CROWN, HAIRBAND].includes(hat) && TOOTHED.includes(front) && teethOf(art)) || (COVERS.includes(hat) && !!browFault(front, browOf(art)));
  });
  const [idle, count] = [[], {}];
  for (const hat of every('hat').slice(1)) {
    const tucks = tucksOf(hat);
    count[hat] = tucks.filter((front) => breaks(hat, front)).length;
    if (tucks.length && !count[hat]) idle.push(HAT_NAMES[hat]);
  }
  assert.deepEqual(idle, []);
});

test('F191｜帽×髪⑨: 王冠・ヘアバンドの下に 短い 歯の列が無い。しまっていないのに おでこに 何も見えない組は、おでこを出す髪だけ', () => {
  for (const hat of [CROWN, HAIRBAND]) for (const front of TOOTHED) assert.ok(!teethOf(wornBy(hat, front, 0, 0)), `${label(hat, front, 0, 0)}: 短い 歯の列`);
  const lost = [];
  for (const hat of COVERS) for (const front of every('front').slice(1)) {
    if (!tuckOf(hat, front) && browOf(wornBy(hat, front, 0, 0)).area < DUST) lost.push(`${hat} × ${front}`);
  }
  assert.deepEqual(lost.filter((s) => !s.startsWith(`${BAND} × `) && !s.endsWith(' × 1')), []);
});
