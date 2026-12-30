// 役割: 「形の決まり」の契約テスト。ほくろ × 口の組。口のよこの ほくろが、口の紙に くっつかない。
//   組で測る（*.pair）: 選べるパーツ 2 つの組み合わせで合否が出る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-mole-mouth.pair.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASE, countOf } from '../../src/core/code.ts';
import { mole as moleOf, MOLE_NAMES } from '../../src/core/details.ts';
import { moleOut } from '../../src/core/details/mole.ts';
import { faceArt, layout } from '../../src/core/draw.ts';
import { check } from '../../src/audit/audit.ts';
import { MOUTH_NAMES } from '../../src/core/features.ts';
import { mouthReach } from '../../src/core/fit.ts';
import { every } from './lib/face-paint.mjs';
import { MOUTH_MOLES } from './lib/face-tags.mjs';

test('ほくろ①口のよこの ほくろは、口の紙から 0.6 以上 はなれる（口の線の はしに くっつかない。口の全部 × 口の大きさ）［F287］', () => {
  for (const kind of MOUTH_MOLES) for (const mouth of every('mouth')) for (const mouthSize of [0, 3, 6]) {
    const L = layout({ ...BASE, mole: kind, mouth, mouthSize });
    const [dot] = moleOf(kind, L);
    const far = Math.min(...mouthReach(mouth).pts.map(([x, y, pad]) => Math.hypot(50 + x * L.mouthS - dot.x, L.mouthY + y * L.mouthS - dot.y) - pad * L.mouthS)) - dot.r;
    assert.ok(far > 0.6, `${MOLE_NAMES[kind]} × ${MOUTH_NAMES[mouth]}（大きさ ${mouthSize}）: ${far.toFixed(2)}`);
  }
});

test('ほくろ②目の下・ほおの ほくろは、ほおに下りる髪に 半分かくれない（輪郭の全部 × 目の間 × 目の高さ。顔まわりの束 × 横をおろした うしろ髪）［F368］', () => {
  const moles = every('mole').filter((kind) => kind > 0 && !MOUTH_MOLES.includes(kind) && MOLE_NAMES[kind] !== 'あご');
  const last = countOf('eyeGap') - 1;
  const bad = [];
  for (const mole of moles) for (const shape of every('shape')) for (const eyeGap of [3, last - 1, last]) for (const eyeY of [0, 1, 3]) {
    const face = { ...BASE, front: 33, back: 35, mole, shape, eyeGap, eyeY };
    for (const v of check(faceArt(face))) if (/mole/.test(v.detail)) bad.push(`${MOLE_NAMES[mole]} 輪郭${shape} 目の間${eyeGap} 目の高さ${eyeY}: ${v.detail}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(moleOut(2, 60.9) < 16.6, '反例: 直す前は ほっそりした輪郭で 16.6 に置いて、束の下に入った');
});
