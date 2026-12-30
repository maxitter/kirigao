// 役割: かぶり物のふちに、小さな髪（点・すじ）が残らない
//   pair ＝ 前髪・うしろ髪・かぶり物を組にして測る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hat-dots.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fringeMin, hatDots } from '../../src/audit/fringeCheck.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { FRONT_NAMES } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { every } from './lib/hairBase.mjs';
import { sideClip, squeezed, tucksOf, untucked } from './lib/hairUntuck.mjs';

const fringeOf = (hat, front, back) => hatDots(faceArt({ ...BASE, hat, front, back }), fringeMin(hat));
/** おさめる組を見る うしろ髪（なし・ショートボブ・ボブ・結んだ髪）。刈った髪の 生えぎわの点は、うしろ髪が 頭の上に あるときだけ出る */
const TUCK_BACKS = [0, 2, 3, 10];
test('F188｜⑯かぶり物の ふちに、ほかの髪から はなれた 小さな髪（点・すじ）が 残らない（かぶり物の全部 ×〔前髪の全部 × うしろ髪なし・ぱっつん × うしろ髪の全部・前髪なし × うしろ髪の全部〕）', () => {
  const bad = [];
  let seen = 0;
  const look = (hat, front, back) => {
    seen++;
    const dots = fringeOf(hat, front, back);
    if (dots.length) bad.push(`${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back}: ${dots.join(' / ')}`);
  };
  for (const hat of every('hat').slice(1)) {
    for (const front of every('front')) look(hat, front, 0);
    for (const back of every('back').slice(1)) {
      look(hat, 3, back);
      look(hat, 0, back);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(seen >= 19 * (36 + 35 * 2), `見た顔 ${seen}`);
});

test('F188｜検査が効いている ⑯: 決まりが おさめると決めた組を、おさめずに描くと 点・すじが出る組がある。おさめた絵では、どの組も 同じ顔で 消えている（うしろ髪 4 種）', () => {
  const left = [];
  let [seen, torn] = [0, 0];
  for (const hat of every('hat').slice(1)) for (const front of tucksOf(hat)) {
    seen++;
    // おさめなくても 点の出ない組は あってよい（決まりは、いちばん安全な側に 倒す）
    if (TUCK_BACKS.some((back) => hatDots(untucked({ hat, front, back }), fringeMin(hat)).length > 0)) torn++;
    for (const back of TUCK_BACKS) {
      const dots = fringeOf(hat, front, back);
      if (dots.length) left.push(`${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back}: ${dots.join(' / ')}`);
    }
  }
  assert.deepEqual(left, []);
  assert.ok(torn >= 14, `おさめる ${seen} 組のうち、おさめないと 点が出る ${torn}`);
});

test('F188｜検査が効いている ⑯: ヘッドホンで おくれ毛を描くと・頭の てっぺんを ぎりぎり通る帯を 髪の無い頭に のせると、すじが出る', () => {
  // 反例の おくれ毛は、ここで作った 変わらない形（耳あての外に ぶら下がる 細い毛束）で組む
  const phones = faceArt({ ...BASE, hat: 11, front: 3, back: 34 });
  const hairT = phones.groups.find((g) => g.key === 'hairBehind').t;
  const strand = { key: 'hairOver', t: hairT, lift: 1.6, each: true, shapes: [{ k: 'p', d: 'M85.6 50 L87 50 L87 54.6 L86.3 55.4 L85.6 54.6 Z', f: '#674835' }] };
  const hung = { ...phones, groups: phones.groups.flatMap((g) => (g.key === 'head' ? [strand, g] : [g])) };
  assert.ok(hatDots(hung, fringeMin(11)).length > 0, 'ヘッドホン: 耳あての外の おくれ毛で すじが出ない');
  assert.deepEqual(fringeOf(11, 3, 34), []);
  // 坊主の頭の てっぺんを ぎりぎり通る帯（ここで作った 変わらない形。ひとつ前の ヘアバンドの布）: 布の上に 頭が 細い線で のぞく。いまの ヘアバンドは、頭の丸みが しっかり見える高さを通る
  const art = faceArt({ ...BASE, hat: 19, front: 1, back: 0 });
  const band = { k: 'p', d: 'M22.4 44 C22.6 27.4 33.6 17.2 50 17.2 C66.4 17.2 77.4 27.4 77.6 44 L74.8 44 C74 31.4 64.6 23.8 50 23.8 C35.4 23.8 26 31.4 25.2 44 Z', f: '#888888', s: '#888888', w: 0.8 };
  const tight = { ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, shapes: [band] } : g)) };
  assert.ok(hatDots(tight, fringeMin(19)).length > 0, 'てっぺんを ぎりぎり通る帯で すじが出ない');
  assert.deepEqual(hatDots(art, fringeMin(19)), []);
});

/** 帽子の横の 丸い切り抜きが ある絵は、その絵の髪で 測り直した物と 同じか */
const staleClip = (art, hat) => art.hatClip !== undefined && art.hatClip !== sideClip(art, hat);
test('F188｜⑯帽子の横の 丸い切り抜きは、おさめたあとの その絵の髪で 測ってある（控えた 切り抜きを、ほかの組の絵に 使い回さない。深くかぶる帽子の全部 × 前髪の全部 × うしろ髪の全部）', () => {
  const bad = [];
  let cut = 0;
  for (const hat of every('hat')) for (const front of every('front')) for (const back of every('back')) {
    const art = faceArt({ ...BASE, hat, front, back });
    if (art.hatClip) cut++;
    if (staleClip(art, hat)) bad.push(`${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back}`);
  }
  assert.deepEqual(bad, []);
  assert.ok(cut >= 100, `切り抜きのある絵 ${cut}`);
});

test('F188｜検査が効いている ⑯: 前髪を 横へ 1.2 倍・1.3 倍に広げた絵と 広げない絵では 切り抜きが ちがう。前のままの 切り抜きは 出る', () => {
  // 広げる量は、テストの中で入れる。どの前髪も こめかみの幅は 帽子とほぼ同じなので、1.2 倍なら 形を直しても 必ず 帽子より 横へ出る
  const [hat, front] = [18, 35];
  const art = untucked({ hat, front });
  const [wide, wider] = [1.2, 1.3].map((by) => squeezed(art, by));
  const clips = [art, wide, wider].map((a) => sideClip(a, hat));
  assert.ok(clips[1] && clips[2], '横へ広げた絵に、丸い切り抜きが無い');
  assert.equal(new Set(clips).size, 3, '広げる量を変えても、切り抜きが 前のまま');
  assert.ok(staleClip({ ...wider, hatClip: clips[1] }, hat));
  assert.ok(!staleClip({ ...wider, hatClip: clips[2] }, hat));
});
