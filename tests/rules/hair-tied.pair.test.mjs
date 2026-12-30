// 役割: 結ぶ髪・編む髪の、結び目・束・編み目
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-tied.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { BACK_NAMES } from '../../src/core/hairBack.ts';
import { HAT_NAMES, hat } from '../../src/core/hats.ts';
import { every } from './lib/hairBase.mjs';
import { overHat } from './lib/hairTied.mjs';

test('F186｜うしろ髪 4: 深くかぶる帽子の 山の横・上に、髪が つき出さない（結ぶ髪は、帽子の下で結ぶ。うしろ髪の全部 × 帽子の全部）', () => {
  const bad = [];
  let seen = 0;
  for (const kind of every('hat').filter((k) => hat(k, '#333').hatY !== null)) {
    for (const back of every('back')) {
      seen++;
      const area = overHat(faceArt({ ...BASE, front: 3, back, hat: kind }));
      if (area > 0.5) bad.push(`${HAT_NAMES[kind]} × ${BACK_NAMES[back]}: 帽子の山の横に 髪が ${area.toFixed(1)}□`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 36 * 9, `見た組 ${seen}`);
});
