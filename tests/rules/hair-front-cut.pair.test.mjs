// 役割: 切りそろえた前髪・影の段・帽子の下の内の線
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-cut.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { RES, dressFront, every } from './lib/hairBase.mjs';
import { CHEEK_ROWS, cheekLine } from './lib/hairInner.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 前髪R: 目の高さ OPEN_ROWS で、横の髪の 内の線が いちばん 外にある所（まん中からの はば）。これより外へ 開くと、顔のふちと「く」の字に ぶつかって、顔が 六角形に見える */
const OPEN_ROWS = [46, 51];
const OPEN_MAX = 22.1;
const opening = (art) => Math.max(...cheekLine(art).flatMap((xs) => xs.slice((OPEN_ROWS[0] - CHEEK_ROWS[0]) * RES, (OPEN_ROWS[1] - CHEEK_ROWS[0]) * RES)));
test('F210｜前髪R: 帽子の下でも、横の髪の 内の線は ほおの上へ まっすぐ下りる（目の高さで 外へ 開いて、顔のふちに 角を 作らない。つばのある帽子の全部 × 前髪の全部 × ボブ・ロング）', () => {
  const bad = [];
  for (const hat of [0, ...tagged('hat', 'brim')]) for (const front of every('front').filter((k) => ![0, 1, 18, 30].includes(k))) for (const back of [3, 7]) {
    const n = opening(faceArt({ ...BASE, front, back, hat }));
    if (n > OPEN_MAX) bad.push(`hat ${hat} × front ${front} × back ${back}: ${n}`);
  }
  assert.deepEqual(bad, []);
});

test('F210｜検査が効いている 前髪R: 目の高さで 外へ 開く 横の髪は 出る', () => {
  const wedge = { k: 'p', d: 'M50 16.5 C67 16.5 79.5 28 79.2 43 L82 60 L78 60 L70.4 44 L70 40 L30 40 L29.6 44 L22 60 L18 60 L20.8 43 C20.5 28 33 16.5 50 16.5 Z', f: '#333333' };
  assert.ok(opening(dressFront([wedge], { fillToo: false })) > OPEN_MAX * 1.02, `${opening(dressFront([wedge], { fillToo: false }))}`);
});
