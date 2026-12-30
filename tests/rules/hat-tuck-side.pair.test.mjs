// 役割: 前髪をしまった組の横の髪は、前髪の種類によらず同じ（決まり B）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-tuck-side.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAND, COVERS, DUST, browOf, sideFault } from '../../src/audit/hatRules.ts';
import { BASE } from '../../src/core/code.ts';
import { tuckOf } from '../../src/core/draw.ts';
import { hiddenAs } from '../../src/core/hatUnder.ts';
import { wornFace } from '../../src/core/pairs.ts';
import { every } from './lib/hairBase.mjs';
import { SEEN, box, label, plus, sampleOf, wornBy } from './lib/hairWorn.mjs';

test('F197｜帽×髪⑥（決まり B）前髪を しまった組の、かぶり物の下の 横の髪は、前髪の種類に よらず 同じ絵（刈った髪・ふつうの髪・巻いた髪の 3 とおりだけ）', () => {
  const bad = [];
  const kinds = new Set();
  for (const [back, shape] of SEEN) for (const hat of COVERS) for (const front of every('front').slice(1)) {
    const worn = wornFace({ ...BASE, front, back });
    const as = hiddenAs(worn.front, worn.back);
    // はちまき × 刈った髪は、上の髪も 刈った面も 帯の上に 見えたまま（しまっていない）。はちまき × ソフトモヒカンは、決まりが 何も しない ＝ そのまま 描く組（生えぎわが 帯に かくれるだけ）
    if (hat === BAND && (as === 'crop' || !tuckOf(hat, worn.front)?.hide)) continue;
    const art = wornBy(hat, front, back, shape);
    const sample = sampleOf(hat, front, back, shape);
    if (!sample || browOf(art).area >= DUST) continue;
    kinds.add(as);
    const why = sideFault(art, sample);
    if (why) bad.push(`${label(hat, front, back, shape)}: ${why}`);
  }
  assert.deepEqual(bad, []);
  assert.deepEqual([...kinds].sort(), ['crop', 'lock']); // 巻いた髪の前髪は 1 種（くるくる）だけ＝手本 そのもの
});

test('F197｜検査が効いている 帽×髪⑥: もみあげの となりに 小さい毛束が 1 つ 残ると 出る。帽子の上の ちがいは 数えない', () => {
  const art = wornBy(2, 2, 0, 0);
  assert.equal(sideFault(art, art), null);
  assert.match(sideFault(plus(art, 'hairFrontFree', box(29, 46, 2, 5)), art) ?? '', /手本の もみあげと ちがう/);
  assert.equal(sideFault(plus(art, 'hairFrontFree', box(45, 2, 6, 6)), art), null);
});
