// 役割: つんつん・とかし上げた髪・巻き毛の、毛束の形
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-lock.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathPoints } from '../../src/core/geom.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { TONE_C, TONE_L } from './lib/hairBase.mjs';
import { OLD_SPIKE_DROP, freeOf, insideLoop, windsIn } from './lib/hairInner.mjs';
import { tagged } from './lib/hairTags.mjs';

/** つんつんの いちばん外の 束: まん中からの いちばん遠い所と、先から 3 下までの 間に 外の線が 内へ もどる 量（大きいと、真横へ そり返って つぼの口に見える） */
const flare = (d, side) => {
  const pts = pathPoints(d, 24).flat().filter(([x]) => side * (x - 50) > 20);
  const [tx, ty] = pts.reduce((a, b) => (side * (b[0] - a[0]) > 0 ? b : a));
  const reach = (y) => Math.max(...pts.flatMap(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    return ay <= y !== by <= y ? [side * (ax + ((bx - ax) * (y - ay)) / (by - ay) - 50)] : [];
  }));
  return { far: side * (tx - 50), kick: side * (tx - 50) - reach(ty + 3) };
};
const [FLARE_FAR, FLARE_KICK] = [33.7, 1.7];
test('F36｜前髪Y⑪つんつんの いちばん外の束は、頭の丸みから ななめ上へ なめらかに 出る（急に 真横へ そり返らない・髪の輪郭より 4.5 より外へ 出ない）', () => {
  const [{ d }] = front(14, TONE_C, TONE_L);
  for (const side of [1, -1]) {
    const { far, kick } = flare(d, side);
    assert.ok(far <= FLARE_FAR && kick < FLARE_KICK, `${far.toFixed(2)} / ${kick.toFixed(2)}`);
  }
  // 反例: 直す前の 右の外の線
  assert.ok(flare('M50 16 L74.8 27.4 C77 26.2 79.6 25.4 82.4 25.2 C80 28.4 79 31.8 79.1 35.2 L79.2 43 L50 43 Z', 1).kick > FLARE_KICK * 1.05);
});

/** 紙の いちばん下の線（x ごと）。紙が 無ければ undefined */
const hemLine = (shapes, x, from = 48) => {
  let y = from;
  while (y > 18 && !shapes.some((s) => s.k === 'p' && windsIn(s.d, x, y))) y -= 0.1;
  return y > 18 ? y : undefined;
};
/** 額へ 垂れる 先の数: 生えぎわ（土台）より DROP_MIN より下へ 出る かたまり（生えぎわが 急に下がる こめかみは 数えない） */
const DROP_MIN = 3;
const drops = (shapes, base) => {
  const out = Array.from({ length: 125 }, (_, i) => 34.5 + i * 0.25 + 0.03).map((x) => (hemLine(shapes, x) ?? 0) - (hemLine(base, x) ?? 0) > DROP_MIN);
  return out.filter((v, i) => v && !out[i - 1]).length;
};
test('F38｜前髪Y⑫つんつんの 毛束の 根もとは 生えぎわの線に まとまり、額へ 垂れる 先は 1 本も 無い', () => {
  const base = front(14, TONE_C, TONE_L);
  assert.equal(drops(freeOf(14), base), 0);
  // 反例: 額へ 垂れる 1 本（直す前の形）
  assert.equal(drops([...freeOf(14), { k: 'p', d: OLD_SPIKE_DROP, f: TONE_L }], base), 1);
  // 反例: 上も下も とがった 葉が 5 枚 並ぶ
  const leaf = (x) => ({ k: 'p', d: `M${x} 10 L${x + 4} 24 L${x} 37.4 L${x - 4} 24 Z`, f: TONE_L });
  assert.ok(drops([36, 43, 50, 57, 64].map(leaf), base) > 3);
});

/** とかし上げた髪の 影を落とす紙（いちばん下の 1枚）と、その上の 毛束の紙の、生えぎわの線の ちがい（影の紙だけが 分け目の角を ななめに 切ると、2 つの角を持つ 出っぱりに見える） */
const hemGap = (cast, rest) => Math.max(...Array.from({ length: 121 }, (_, i) => 35 + i * 0.25 + 0.03).map((x) => (hemLine([cast], x) ?? 0) - (hemLine(rest, x) ?? 0)));
const HEM_GAP = 0.2;
test('F29｜前髪Y⑬とかし上げた髪の 影の紙は、毛束の紙と 同じ 生えぎわを通る（かきあげの 分け目の角を 切らない）', () => {
  for (const kind of tagged('front', 'combed')) {
    const free = freeOf(kind);
    const at = free.findIndex((s) => s.lift === 0.6);
    const gap = hemGap(free[at], free.slice(at + 1));
    assert.ok(gap < HEM_GAP, `${FRONT_NAMES[kind]}: ${gap.toFixed(2)}`);
  }
  // 反例: 角の両わきの 点だけを 通る紙
  const over = { k: 'p', d: 'M30 20 L70 20 L70 33 L41.3 31 L38.8 28.6 L36 31.5 L30 38 Z' };
  assert.ok(hemGap({ k: 'p', d: 'M30 20 L70 20 L70 33 L41.3 31 L36 31.5 L30 38 Z' }, [over]) > HEM_GAP * 2);
});

/** おでこ出しの 明るい束（右半分）の 先の 高さの 差。同じ高さに 2 本 並ぶと、フォークの先に見える */
const tipGap = (shapes) => {
  const tips = shapes.filter((s) => s.f !== TONE_C).map((s) => Math.max(...pathPoints(s.d, 16).flat().map(([, y]) => y))).sort((a, b) => a - b);
  return Math.min(...tips.slice(1).map((y, i) => y - tips[i]));
};
const TIP_GAP = 4;
test('F35｜前髪Y⑭おでこ出しの 束は、先が 同じ高さに 2 本 並ばず、どれも 地の髪へ 影を落として 重なる（2 段の屋根・フォーク・色だけの帯に 見えない）', () => {
  const free = freeOf(22);
  assert.ok(tipGap(free) > TIP_GAP, `${tipGap(free)}`);
  const locks = free.filter((s) => s.f !== TONE_C);
  assert.ok(locks.length > 0 && locks.every((s) => s.lift > 0), JSON.stringify(locks.map((s) => s.lift)));
  assert.ok(tipGap([{ d: 'M50.7 8 L76.4 47.6 L50.7 18.6 Z', f: TONE_L }, { d: 'M50.7 21 L75 46 L50.7 26 Z', f: '#808080' }]) < TIP_GAP * 0.95);
});

/** オールバックの 筋（髪の色でない紙）の、高さ 22 での はば: いちばん太い筋 ÷ いちばん細い筋 */
const streakSpread = (shapes) => {
  const wide = shapes.filter((s) => s.f !== TONE_C).flatMap((s) => pathPoints(s.d, 16).map((loop) => Array.from({ length: 601 }, (_, i) => 20 + i * 0.1).filter((x) => insideLoop(loop, x, 22)).length)).filter((n) => n > 2);
  return Math.max(...wide) / Math.min(...wide);
};
const STREAK_SPREAD = 2.5;
test('F40｜前髪Y⑮オールバックの 筋は、太さが ふぞろい（同じ太さの しまが 左右に 並ばない）', () => {
  assert.ok(streakSpread(freeOf(15)) > STREAK_SPREAD, `${streakSpread(freeOf(15)).toFixed(2)}`);
  assert.ok(streakSpread([{ d: 'M30 10 L34 10 L34 40 L30 40 Z M66 10 L70 10 L70 40 L66 40 Z', f: TONE_L }, { d: 'M42 10 L45 10 L45 40 L42 40 Z', f: TONE_L }]) < STREAK_SPREAD * 0.95);
});

/** 上の輪郭の 毛先: 両わきの 谷より PEAK_MIN より 高い 山の数 */
const PEAK_MIN = 1.7;
const peaks = (d) => {
  const loop = pathPoints(d, 24);
  const top = Array.from({ length: 150 }, (_, i) => 35 + i * 0.3).map((x) => { let y = 0; while (y < 40 && !loop.some((l) => insideLoop(l, x, y))) y += 0.1; return y; });
  let [n, high, low, up] = [0, Infinity, -Infinity, true];
  for (const y of top) {
    if (up) { high = Math.min(high, y); if (y > high + PEAK_MIN) { n++; up = false; low = y; } } else { low = Math.max(low, y); if (y < low - PEAK_MIN) { up = true; high = y; } }
  }
  return n;
};
test('F42｜前髪Y⑯アップバングの 毛先は、はっきりした 2 つの山（紙の やぶれのような 小さな 切れこみに しない）', () => {
  assert.equal(peaks(front(13, TONE_C, TONE_L)[0].d), 2);
  // 反例: 直す前の 小さな 切れこみ
  assert.ok(peaks('M36 16.6 C39.8 14.4 43.6 12.6 48 11.4 C47.8 12.6 48.6 13 50 12.2 C53 10.8 56.6 10 60.6 10 C60 11 60.2 12 61 12.8 C64.4 12.2 68 12.8 71.4 14.8 C70.6 15.6 70.6 16.6 71.2 17.4 C76.8 23.4 79.8 32.6 79.2 43 L30 43 Z') < 2);
});

/** 毛束（色ちがいの紙）の先で、横の髪の 内のふちを またぐ物（先の点から 左右 FRONT8_ROOM の 片方だけが 横の髪の中 ＝ ふちとの間に 肌の細い くさびが できる） */
const FRONT8_ROOM = 1.4;
const FRONT8_onEdge = (strand, side) => pathPoints(strand.d, 16).map((loop) => loop.reduce((a, b) => (b[1] > a[1] ? b : a))).filter(([x, y]) => new Set([-FRONT8_ROOM, 0, FRONT8_ROOM].map((dx) => windsIn(side.d, x + dx, y - 0.2))).size > 1);
test('F60｜前髪Y⑰毛先で 下のふちを 作る前髪の 毛束の先は、横の髪の ふちを またがない（ふちとの間に、肌の くさびを 作らない）', () => {
  for (const kind of tagged('front', 'tufted')) {
    const free = freeOf(kind);
    // 毛束 ＝ 髪の上だけに 描く紙（within）のうち、色が 横の髪と ちがう物
    const locks = free.filter((s) => s.within && s.f !== free[0].f);
    assert.ok(locks.length >= 1, FRONT_NAMES[kind]);
    assert.deepEqual(locks.flatMap((s) => FRONT8_onEdge(s, free[0])), [], FRONT_NAMES[kind]);
  }
  // 反例: 先が 横の髪の ふちの すぐ内がわで 終わる束（直す前の 顔まわり）
  assert.equal(FRONT8_onEdge({ d: 'M54 11 L66 24 L70.4 45.8 L62 30 Z' }, freeOf(33)[0]).length, 1);
});

/** うずの線の、となりの区間との 向きの ちがいの 最大（ラジアン）と、巻いた数 */
const swirlTurn = (loop) => {
  const dir = loop.slice(1).map(([x, y], i) => [x - loop[i][0], y - loop[i][1]]).filter(([x, y]) => Math.hypot(x, y) > 0.02).map(([x, y]) => Math.atan2(y, x));
  const turn = dir.slice(1).map((a, i) => { const v = a - dir[i]; return v - Math.PI * 2 * Math.round(v / (Math.PI * 2)); });
  return { sharp: Math.max(...turn.map(Math.abs)), round: Math.abs(turn.reduce((a, b) => a + b, 0)) / (Math.PI * 2) };
};
const [SWIRL_SHARP, SWIRL_ROUND] = [0.4, 1];
test('F27｜前髪Y⑱巻き毛の うずは、角の無い曲線で 1 周より 多く 巻く（数字の 6・9 に 見えない）', () => {
  for (const afro of [false, true]) {
    const lines = front(18, TONE_C, TONE_L, false, afro).filter((s) => s.k === 'p' && s.s && !(s.f && s.f !== 'none')).flatMap((s) => pathPoints(s.d, 8));
    assert.ok(lines.length >= 7);
    for (const loop of lines) {
      const { sharp, round } = swirlTurn(loop);
      assert.ok(sharp < SWIRL_SHARP && round > SWIRL_ROUND, `角 ${sharp.toFixed(2)}・${round.toFixed(2)} 周`);
    }
  }
  // 反例: 角のある 折れ線
  assert.ok(swirlTurn([[4, 0], [2, -3], [-2, -2], [-2, 2], [1, 1]]).sharp > SWIRL_SHARP * 1.5);
});
