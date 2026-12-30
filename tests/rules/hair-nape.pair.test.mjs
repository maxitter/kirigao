// 役割: えりあし・ウルフの毛先と、耳を出す髪・耳にかけた髪
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-nape.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { CAP, RES, SIZE, STAGE_BOX, STAGE_SIZE, backFace, every, paperPair, plainFace, rehair } from './lib/hairBase.mjs';
import { earStubs } from './lib/hairHem.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 耳にかけた髪型で、耳（顔から出ている所）の 見えている割合。これより小さいと、耳にかけたように見えない（点検の V2 と 同じ半分） */
const EAR_SEEN = 0.5;
const earSeen = (art) => {
  const p = paint(art, RES);
  const [ears, head] = [p.keys.indexOf('ears'), p.keys.indexOf('head')];
  let [all, seen] = [0, 0];
  for (let q = 0; q < SIZE * SIZE; q++) {
    if (!p.masks[ears][q] || p.masks[head][q]) continue;
    all++;
    if (p.top[q] === ears) seen++;
  }
  return seen / all;
};
test('F113｜うしろ髪 10: 耳にかけた髪（ロング・外ハネの 耳かけ）は、耳を かくさない（前髪の全部 × 横に広い輪郭 × 外へ開いた耳 × 輪の耳かざり）', () => {
  const bad = [];
  for (const back of tagged('back', 'tucked')) for (const bangs of every('front')) for (const shape of [3, 4, 9]) for (const earring of [0, 4]) {
    const seen = earSeen(faceArt({ ...BASE, back, front: bangs, shape, ear: 2, earring }));
    if (seen <= EAR_SEEN) bad.push(`${BACK_NAMES[back]} × 前髪 ${bangs} × ${SHAPE_NAMES[shape]} × 耳かざり ${earring}: 耳が ${(seen * 100).toFixed(0)}%`);
  }
  assert.deepEqual(bad, []);
});

test('F113｜検査が効いている うしろ髪 10: 耳の上半分に かぶさる束は、耳が 半分も見えない', () => {
  const over = paperPair('M68 44 L84 44 L84 58 L68 58 Z');
  assert.ok(earSeen(rehair(plainFace({ shape: 9, ear: 2 }), { hairBehind: [CAP], hairOver: over })) < EAR_SEEN);
});

/** 耳にかけた束（hairOver）が、うしろの髪の面より 外へ 出ている面積 */
const TUCK_OUT = 3;
test('F114｜うしろ髪 17: 耳にかけた髪の束は、頭の外へ ふくらまない（うしろの髪の面の 中に おさまる）・耳の横で 短く 終わらない（耳の上から すそまで 1本。前髪の全部）', () => {
  for (const back of tagged('back', 'tucked')) for (const front of every('front').filter((f) => ![1, 30].includes(f))) {
    const art = backFace({ back, front });
    assert.equal(earStubs(art), 0, `${BACK_NAMES[back]} × 前髪 ${front}: 耳の横で 終わる束がある`);
    const g = art.groups.find((it) => it.key === 'hairBehind');
    const [sheet, lockMask] = [raster([g.shapes[0]], g.t, RES, STAGE_BOX), raster([g.shapes[1]], g.t, RES, STAGE_BOX)];
    const rows = [...lockMask.keys()].filter((q) => lockMask[q]).map((q) => Math.floor(q / STAGE_SIZE) / RES + STAGE_BOX.y);
    assert.ok(Math.min(...rows) < 40 && Math.max(...rows) > 72, `${BACK_NAMES[back]}: 束が 耳の上から すそまで 続いていない`);
    const out = lockMask.reduce((n, v, q) => n + (v && !sheet[q] && q < 114 * RES * STAGE_SIZE ? 1 : 0), 0) / RES ** 2;
    assert.ok(out < TUCK_OUT, `${BACK_NAMES[back]}: 外へ ${out.toFixed(1)}□`);
  }
});
