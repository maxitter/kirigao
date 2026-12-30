// 役割: 前髪の横の毛束とおろした髪の間の、肌のくさび（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import assert from 'node:assert/strict';
import { BASE } from '../../../src/core/code.ts';
import { coversEars } from '../../../src/core/hairBack.ts';
import { FRONT_NAMES } from '../../../src/core/hairFront.ts';
import { every } from './hairBase.mjs';
import { SLIT_MAX, slitOf, withoutLock } from './hairInner.mjs';

/** 前髪N: 前髪の横の毛束と うしろ髪の横の面の間に、肌の くさびが あかない。輪郭の一部だけを受け取る（重いので、テストを 4 つのファイルに分けている） */
export const checkCheekWedge = (shapes) => {
  const bad = [];
  for (const front of every('front')) {
    for (const back of every('back').filter((k) => coversEars(k))) {
      for (const shape of shapes) {
        const n = slitOf(withoutLock({ ...BASE, front, back, shape }));
        if (n > SLIT_MAX) bad.push(`${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back} × 輪郭 ${shape}: 長さ ${n}`);
      }
    }
  }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length} 組`);
};
