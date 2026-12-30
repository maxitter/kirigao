// 役割: 前髪が落とす影・毛束の重なり
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-shade.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathPoints } from '../../src/core/geom.ts';
import { frontFlow } from '../../src/core/hairFlow.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { TONE_C, TONE_L, every } from './lib/hairBase.mjs';
import { freeOf, windsIn } from './lib/hairInner.mjs';
import { tagged } from './lib/hairTags.mjs';

const casts = (s) => (s.lift ?? 1) > 0;
/** 司令塔が 作り直す 4 種（坊主・ツーブロック・ベリーショート・ソフトモヒカン）と なし は 見ない */
const MY_FRONTS = every('front').filter((k) => ![0, 1, 25, 26, 30].includes(k));
/** 切りそろえた前髪の 額の影: 下のはしの すぐ上を おおう「影を落とす紙」の 枚数（x ごと）。帯ごとに 影を落とすと、つぎ目だけ 2 枚に なって、額に 影の点が 並ぶ。
 *   描く範囲（within）が 下のはしで 終わる紙の影は、額へ 出ないので 数えない */
const HEM_FRONTS = tagged('front', 'cut');
const hemLayers = (shapes) => new Set(Array.from({ length: 105 }, (_, i) => 39.52 + i * 0.2).map((x) => {
  let hem = 52;
  while (hem > 30 && !shapes.some((s) => windsIn(s.d, x, hem))) hem -= 0.2;
  return shapes.filter((s) => casts(s) && windsIn(s.d, x, hem - 0.3) && (!s.within || windsIn(s.within, x, hem + 0.3))).length;
})).size;
test('F32｜前髪Y①切りそろえた前髪が 額に落とす影は、下のはし全体で 1 枚（つぎ目の 真下に 影の点が 並ばない）', () => {
  for (const kind of HEM_FRONTS) assert.equal(hemLayers(freeOf(kind)), 1, FRONT_NAMES[kind]);
  // 反例: どの帯も 影を 額へ 落とす（範囲を 切らない・範囲が 額まで ある）
  for (const within of [undefined, 'M0 0 H100 V100 H0 Z']) assert.ok(hemLayers(freeOf(3).map((s) => (s.within ? { ...s, lift: undefined, within } : s))) > 1);
});

/** 横の髪の紙（髪の色・もみあげの先まで 届く・影を落とす）が、右がわへ 影を落とす ふちのうち、髪の上に むき出しの長さ（たて）。途中で始まる 細い濃い線に見える */
const templeLines = (kind, shapes) => {
  const hair = front(kind, TONE_C, TONE_L).filter((s) => s.k === 'p');
  let long = 0;
  shapes.forEach((s, i) => {
    if (!casts(s) || s.f !== TONE_C || !pathPoints(s.d, 8).flat().some(([x, y]) => y > 50.5 && Math.abs(x - 50) > 23)) return;
    const later = shapes.slice(i + 1);
    const seen = (x, y) => !later.some((o) => windsIn(o.d, x, y));
    for (const [from, to] of [[19, 34], [68, 79]]) {
      let run = 0;
      let last;
      for (let y = 26; y < 50; y += 0.25) {
        let edge;
        for (let x = from; x < to; x += 0.1) if (windsIn(s.d, x, y) && !windsIn(s.d, x + 0.1, y)) edge = x + 0.1;
        // ねている ふち（右下へ ずれる影が 紙の下に かくれる）は 数えない
        const steep = edge !== undefined && last !== undefined && Math.abs(edge - last) < 0.25;
        last = edge;
        const bare = steep && seen(edge + 0.35, y) && seen(edge + 0.1, y) && [0, 1.2].every((k) => hair.some((o) => windsIn(o.d, edge + 0.5, y + k)));
        run = bare ? run + 0.25 : 0;
        long = Math.max(long, run);
      }
    }
  });
  return long;
};
const TEMPLE_MAX = 1.5;
test('F68｜前髪Y②横の髪・とかし上げた髪の はしの影は、髪の上に 線で 出ない（左の こめかみの 途中で始まる線・右の こめかみから 耳の前までの 定規の線）', () => {
  const bad = MY_FRONTS.filter((k) => k !== 18).map((k) => [FRONT_NAMES[k], templeLines(k, freeOf(k))]).filter(([, n]) => n > TEMPLE_MAX);
  assert.deepEqual(bad, []);
  // 反例: もみあげの紙が そのまま 影を落とす（直す前の作り）
  const side = freeOf(2).find((s) => s.lift === 0 && windsIn(s.d, 25.4, 52));
  assert.ok(templeLines(2, [{ ...side, lift: undefined }]) > TEMPLE_MAX * 2);
  // 反例: とかし上げた髪の、もみあげの先まで ある 紙が そのまま 影を落とす
  const combed = freeOf(16).filter((s) => s.lift === 0);
  assert.ok(templeLines(16, combed.map((s) => ({ ...s, lift: 0.6 }))) > TEMPLE_MAX * 2);
});

/** 左右で 1枚の紙（2つの輪）が、重なって 打ち消し合う（ぬけた所の ふちが、髪の毛 1本のような 線に見える） */
const pairHoles = (s) => {
  const loops = s.d.split(/(?=M)/).filter((d) => d.trim());
  let n = 0;
  if (loops.length === 2) for (let x = 44; x <= 56; x += 0.25) for (let y = 17; y < 44; y += 0.5) if (loops.every((d) => windsIn(d, x, y)) && !windsIn(s.d, x, y)) n++;
  return n;
};
test('F33｜前髪Y③左右で 1枚の毛束は、まん中で 重なって ぬけない（オールバックの 頭頂の 1本線）', () => {
  for (const kind of MY_FRONTS) for (const s of freeOf(kind)) assert.equal(pairHoles(s), 0, FRONT_NAMES[kind]);
  assert.ok(pairHoles({ d: 'M50 28 L60 28 L58 14 L40 14 Z M50 28 L40 28 L42 14 L60 14 Z' }) > 0);
});

/** 斜めに流す髪の 奥の毛束（土台に のる紙）に、髪の色でない物が ある（手前の束の すきまに、毛先の無い 明るい ひし形・三角で のぞく） */
const SWEPT_FRONTS = tagged('front', 'slant');
const brightUnder = (shapes) => shapes.filter((s) => s.f !== TONE_C).length;
test('F34｜前髪Y④斜めに流す髪の すきまに のぞく 奥の毛束は、髪の色だけ', () => {
  for (const kind of SWEPT_FRONTS) assert.equal(brightUnder(frontFlow(kind, TONE_C, TONE_L).on), 0, FRONT_NAMES[kind]);
  assert.ok(brightUnder([{ k: 'p', d: 'M37 17 L57 25 L75 48 Z', f: TONE_L }]) > 0);
});
