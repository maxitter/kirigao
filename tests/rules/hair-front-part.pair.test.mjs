// 役割: 分け目・つんつんの横・くるくるの玉の間・もみあげのふち
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-part.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES, coversEars } from '../../src/core/hairBack.ts';
import { RES, every } from './lib/hairBase.mjs';

/** 巻き毛の 外がわ（高さ rows・枠の座標）で、いちばん外が 前髪の層でない 高さの数（玉と玉の間に、うしろ髪の まっすぐな ふちが のぞく） */
const CURL_ROWS = [31, 42];
const bareRows = (art) => {
  const p = paint(art, RES);
  let n = 0;
  for (let y = CURL_ROWS[0] * RES; y < CURL_ROWS[1] * RES; y++) for (const dir of [1, -1]) {
    let x = dir > 0 ? 0 : p.size - 1;
    while (x > 0 - (dir > 0) && x < p.size && !String(p.keys[p.top[y * p.size + x]] ?? '').startsWith('hair')) x += dir;
    const key = String(p.keys[p.top[y * p.size + x]] ?? '');
    if (key.startsWith('hair') && !key.startsWith('hairF')) n++;
  }
  return n;
};
test('F69｜前髪Y⑦くるくるの 外がわの 玉と玉の間に、横をおろした うしろ髪の まっすぐな ふちが のぞかない', () => {
  // ハーフツインは、横に 結んだ束そのものが 玉より 外に下がる
  const bad = every('back').filter((k) => coversEars(k) && BACK_NAMES[k] !== 'ハーフツイン').map((back) => [BACK_NAMES[back], bareRows(faceArt({ ...BASE, front: 18, back }))]).filter(([, n]) => n > 0);
  assert.deepEqual(bad, []);
  // 反例: いちばん下の玉が 小さい（直す前の大きさ）
  const art = faceArt({ ...BASE, front: 18, back: 3 });
  const small = { ...art, groups: art.groups.map((g) => (g.key === 'hairFront' ? { ...g, shapes: g.shapes.map((s) => (s.k === 'e' && s.y > 45 ? { ...s, x: s.x > 50 ? 75.6 : 24.4, y: 46.8, rx: 5.4, ry: 5 } : s)) } : g)) };
  assert.ok(bareRows(small) > 0);
});
