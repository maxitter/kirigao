// 役割: かぶり物のふちから、額の毛の先だけがぶら下がらない・はちまきの上に生えぎわの線が残らない（決まり D）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-rim.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { PHONES } from '../../src/audit/hatRules.ts';
import * as HAT8 from '../../src/audit/hatRules.ts';
import { RES, every } from './lib/hairBase.mjs';
import { HAT8_SEEN, HAT8_art, HAT8_at, HAT8_plus, HAT8_rim, HAT8_split, HAT8_sweep } from './lib/hairRim.mjs';

test('F201｜帽×髪⑩（決まり D）かぶり物の ふちから、額の毛の 先だけが 1〜2 本 ぶら下がらない（生えぎわが かくれると、つめ・かざりの 切れはしに 見える。額の前に ふちが 来る かぶり物の全部 × 前髪の全部）', () => {
  // 額の前に ふちが 来る物だけ（カチューシャ・髪かざり 3 種は 髪の上に のるので、ふちで 髪を 切らない）
  assert.deepEqual(HAT8_sweep([...HAT8.COVERS, HAT8.CROWN, HAT8.HAIRBAND, HAT8.PHONES], every('front'), (art) => HAT8.loneLocks(art).join(' / ')), []);
});

test('F201｜検査が効いている 帽×髪⑩: 王冠の ふちから 下がる かぎ形の毛 1 本（直す前の形）は 出る。間を あけて 何本も 下りる前髪は 出ない', () => {
  const art = HAT8_art(HAT8.CROWN, 15);
  const y = HAT8_rim(art);
  const hook = (x) => `M${x} ${y - 6} H${x + 4.4} V${y - 1} C${x + 4.4} ${y + 3} ${x + 3.4} ${y + 6} ${x + 1} ${y + 7} C${x + 2.4} ${y + 4} ${x + 1.4} ${y + 2} ${x} ${y - 1} Z`;
  assert.match(HAT8.loneLocks(HAT8_plus(art, 'hairFrontFree', hook(45))).join(''), /ぶら下がる毛/);
  // 横の髪に つながらない 頭（坊主）で 3 本 並べる
  assert.deepEqual(HAT8.loneLocks(HAT8_plus(HAT8_art(HAT8.CROWN, 1), 'hairFrontFree', [40, 47, 54].map(hook).join(' '))), []);
  assert.equal(HAT8.loneLocks(HAT8_plus(HAT8_art(HAT8.CROWN, 1), 'hairFrontFree', [40, 54].map(hook).join(' '))).length, 2);
});

/** 帯の すぐ上 HAT8_NEAR の 間に、横に 走る つぎ目（色が 変わる・上の紙が 影を 落とす 所）が ある 縦の線の 割合（まん中から 12 の間） */
const [HAT8_NEAR, HAT8_SEAM] = [5, 0.35];
const HAT8_seams = (art) => {
  const q = HAT8_split(art);
  const p = paint(q, RES);
  let [n, all] = [0, 0];
  for (let x = 38 * RES; x < 62 * RES; x++, all++) {
    let y = 0;
    while (q.groups[p.top[y * p.size + x]]?.key !== 'hat') y++;
    for (let k = 2; k <= HAT8_NEAR * RES; k++) {
      const [up, low] = [p.top[(y - k) * p.size + x], p.top[(y - k + 1) * p.size + x]];
      if (up !== low && (q.groups[up].shapes[0].f !== q.groups[low].shapes[0].f || (up > low && q.groups[up].lift))) { n++; break; }
    }
  }
  return n / all;
};
test('F202｜帽×髪⑪はちまきの すぐ上の 髪に、うめる前の 生えぎわの弧・額の毛の 丸い線が 残らない（立てた毛・かきあげた毛は、帯の 中から 上へ のびる）', () => {
  for (const [back, shape] of HAT8_SEEN) for (const front of [14, 35]) {
    const seam = HAT8_seams(HAT8_art(HAT8.BAND, front, back, shape));
    assert.ok(seam < HAT8_SEAM, `${HAT8_at(HAT8.BAND, front, back, shape)}: ${seam.toFixed(2)}`);
  }
});

test('F202｜検査が効いている 帽×髪⑪: 帯の 上に 生えぎわの弧で 終わる 影つきの 髪を 足すと 出る', () => {
  const art = HAT8_art(HAT8.BAND, 14);
  const top = (() => { const p = paint(art, RES); let y = 0; while (p.keys[p.top[y * p.size + 50 * RES]] !== 'hat') y++; return y / RES; })();
  const d = `M34 ${top - 14} H66 V${top - 1} Q50 ${top - 5} 34 ${top - 1} Z`;
  const arc = HAT8_plus(art, 'hairFrontFlow', d);
  assert.ok(HAT8_seams({ ...arc, groups: arc.groups.map((g) => (g.shapes[0].d === d ? { ...g, lift: 0.6 } : g)) }) > 0.8);
});
