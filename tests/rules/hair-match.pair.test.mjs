// 役割: 前髪とうしろ髪の組み合わせの決まり（pairs.ts）
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-match.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { hasSides } from '../../src/core/hairBack.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { pickFace, wornFace } from '../../src/core/pairs.ts';
import { RES, every } from './lib/hairBase.mjs';

/** 巻いた うしろ髪（アフロ・パーマ） */
const CURLY = [18, 19];
/** ⑱ で見る 額の上の点（枠の座標）: 頭の紙の中で、どの前髪でも 髪が かぶさる所（生えぎわより上） */
const CROWN_SPOT = [50, 20];
const topKeyAt = (art, [x, y]) => {
  const p = paint(art, RES);
  const i = p.top[Math.round(y * RES) * p.size + Math.round(x * RES)];
  return i < 0 ? null : p.keys[i];
};
const HAIR_KEYS = ['hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree'];
const shapesOf = (art, key) => art.groups.filter((g) => g.key === key).flatMap((g) => g.shapes);
test('F75・F78・F79・F81｜⑱組み合わせの決まり: 前髪なし × うしろ髪（なし・サイドだけ のほか）では 額の上が 髪・横を刈った髪に うしろ髪を重ねない・アフロとパーマは 巻いた前髪とだけ 重ねる・留める髪の無い頭に かざりを付けない・ツーブロックの刈った面は 横の髪と重ねない', () => {
  const bad = [];
  const BACK_KEYS = ['hairBehind', 'hairOver', 'hairTail', 'hairShoulder', 'hairBehindFlow'];
  const backDrawn = (art) => BACK_KEYS.some((k) => shapesOf(art, k).length > 0);
  for (const back of every('back')) {
    const none = faceArt({ ...BASE, front: 0, back });
    const key = topKeyAt(none, CROWN_SPOT);
    // うなじの髪（えりあし・えりあし長め）も、上の髪と いっしょに描く（坊主頭の 耳の下から 髪を出さない）。肌のままなのは なし・サイドだけ
    const bareTop = back === 0 || back === 24;
    if (!bareTop && !HAIR_KEYS.includes(key)) bad.push(`前髪なし × うしろ髪 ${back}: 額の上が 髪でない（${key}）`);
    if (bareTop && key !== 'head') bad.push(`前髪なし × うしろ髪 ${back}（頭の上に髪を描かない）: 額の上に 髪が出た（${key}）`);
    // 前髪なしの 上の髪: アフロ・パーマには くるくる、ほかは オールバック（同じ絵）
    if (!bareTop) {
      const same = JSON.stringify(none.groups) === JSON.stringify(faceArt({ ...BASE, front: CURLY.includes(back) ? 18 : 15, back }).groups);
      if (!same) bad.push(`前髪なし × うしろ髪 ${back}: 上の髪が ${CURLY.includes(back) ? 'くるくる' : 'オールバック'} の絵でない`);
    }
    for (const front of [1, 30]) {
      const art = faceArt({ ...BASE, front, back });
      if (backDrawn(art)) bad.push(`前髪 ${front} × うしろ髪 ${back}: 横を刈った髪に、うしろ髪が 描かれている`);
    }
    // 巻いた うしろ髪（アフロ・パーマ）は、巻いた前髪（くるくる・ツイストパーマ）と 前髪なし（＝くるくる）のときだけ 描く
    if (CURLY.includes(back)) {
      for (const front of every('front')) {
        const want = front === 0 || [18, 34].includes(front);
        if (backDrawn(faceArt({ ...BASE, front, back })) !== want) bad.push(`前髪 ${front} × うしろ髪 ${back}: 巻いた うしろ髪が ${want ? '描かれていない' : 'まっすぐな前髪の うしろに 描かれている'}`);
      }
    }
    const two = faceArt({ ...BASE, front: 25, back });
    // サイドだけ（24）は 上に髪があると 描かない → 刈った面は そのまま見える
    if ((hasSides(back) && back !== 24 && !CURLY.includes(back)) !== (shapesOf(two, 'hairShaved').length === 0)) bad.push(`ツーブロック × うしろ髪 ${back}: 刈った面の 出し方が 決まりと ちがう`);
  }
  for (const hat of [8, 9, 10]) {
    for (const [front, back, want] of [[0, 0, false], [1, 0, false], [30, 0, true], [1, 1, false], [1, 7, false], [0, 1, true], [0, 3, true], [0, 18, true], [3, 0, true], [25, 0, true], [0, 24, false]]) {
      const got = shapesOf(faceArt({ ...BASE, front, back, hat }), 'hat').length > 0;
      if (got !== want) bad.push(`${HAT_NAMES[hat]} × 前髪 ${front} × うしろ髪 ${back}: かざりが ${got ? '描かれている' : '描かれていない'}`);
    }
  }
  assert.deepEqual(bad, []);
  // 選んだ番号は 変えない（絵だけが変わる）。決まりに かからない顔は、同じ物を返す
  const plain = { ...BASE, front: 3, back: 7, hat: 9 };
  assert.equal(wornFace(plain), plain);
  const picked = { ...BASE, front: 0, back: 7 };
  wornFace(picked);
  assert.equal(picked.front, 0);
});

test('F82・F83｜⑱選んだら 絵が変わる: 坊主・ソフトモヒカンのまま うしろ髪を選ぶと、前髪が オールバック（アフロ・パーマなら くるくる）に替わって うしろ髪が 絵に出る。巻いていない前髪のまま アフロ・パーマを選ぶと、前髪が くるくる に替わる。サイドだけ を選ぶと、前髪が なし に替わって 横の髪が 絵に出る。ほかの選び方は、選んだパーツだけが変わる', () => {
  const backDrawn = (face) => ['hairBehind', 'hairOver', 'hairTail', 'hairShoulder', 'hairBehindFlow'].some((k) => shapesOf(faceArt(face), k).length > 0);
  const bad = [];
  for (const front of [1, 30]) {
    for (const back of every('back')) {
      const next = pickFace({ ...BASE, front }, 'back', back);
      if (next.back !== back) bad.push(`前髪 ${front} で うしろ髪 ${back} を選んだのに、うしろ髪が ${next.back}`);
      const want = back === 0 ? front : back === 24 ? 0 : CURLY.includes(back) ? 18 : 15;
      if (next.front !== want) bad.push(`前髪 ${front} で うしろ髪 ${back} を選んだら、前髪が ${next.front}（${want} のはず）`);
      if (back !== 0 && !backDrawn(next)) bad.push(`前髪 ${front} で うしろ髪 ${back} を選んでも、うしろ髪が 絵に出ない`);
    }
  }
  // サイドだけ（24）は 頭の上に髪の無い人の 横の髪: どの前髪のまま選んでも、前髪は「なし」に替わって 横の髪が 絵に出る。前髪のあるまま 残った サイドだけ は 描かない（番号は そのまま）
  for (const front of every('front')) {
    const next = pickFace({ ...BASE, front }, 'back', 24);
    if (next.front !== 0 || next.back !== 24) bad.push(`前髪 ${front} で サイドだけ を選んだら、前髪 ${next.front}・うしろ髪 ${next.back}`);
    if (!backDrawn(next)) bad.push(`前髪 ${front} で サイドだけ を選んでも、横の髪が 絵に出ない`);
    if (front !== 0 && backDrawn({ ...BASE, front, back: 24 })) bad.push(`前髪 ${front} の下に、見えない サイドだけ を描いている`);
    const kept = pickFace({ ...BASE, front: 0, back: 24 }, 'front', front);
    if (kept.front !== front || kept.back !== 24) bad.push(`サイドだけ のまま 前髪 ${front} を選んだら、前髪 ${kept.front}・うしろ髪 ${kept.back}`);
  }
  // 巻いた うしろ髪（アフロ・パーマ）: 巻いていない前髪のまま選ぶと、前髪が くるくる に替わる。前髪なし・巻いた前髪は そのまま。どれも うしろ髪が 絵に出る
  for (const back of CURLY) {
    for (const front of every('front')) {
      const next = pickFace({ ...BASE, front }, 'back', back);
      const want = front === 0 || [18, 34].includes(front) ? front : 18;
      if (next.back !== back || next.front !== want) bad.push(`前髪 ${front} で うしろ髪 ${back} を選んだら、前髪 ${next.front}・うしろ髪 ${next.back}（前髪 ${want} のはず）`);
      if (!backDrawn(next)) bad.push(`前髪 ${front} で うしろ髪 ${back} を選んでも、うしろ髪が 絵に出ない`);
    }
    // 逆: アフロのまま まっすぐな前髪を選ぶ → 番号は そのまま（うしろ髪は 描かれず、巻いた前髪に戻すと また出る）
    const straight = pickFace({ ...BASE, front: 18, back }, 'front', 3);
    assert.deepEqual([straight.front, straight.back], [3, back]);
    assert.equal(backDrawn(straight), false);
    assert.equal(backDrawn(pickFace(straight, 'front', 34)), true);
  }
  // うしろ髪のあるまま 坊主を選ぶ: 番号は そのまま（うしろ髪は 描かれず、ほかの前髪に戻すと また出る）
  const cropped = pickFace({ ...BASE, front: 3, back: 7 }, 'front', 1);
  assert.deepEqual([cropped.front, cropped.back], [1, 7]);
  assert.equal(backDrawn(cropped), false);
  assert.equal(backDrawn(pickFace(cropped, 'front', 3)), true);
  // ほかの選び方は、選んだパーツだけが変わる
  for (const [part, value] of [['back', 7], ['front', 0], ['hat', 9], ['wear', 4], ['eye', 3]]) {
    const from = { ...BASE, front: 3, back: 3 };
    assert.deepEqual(pickFace(from, part, value), { ...from, [part]: value }, `${part} ${value}`);
  }
  assert.deepEqual(bad, []);
});
