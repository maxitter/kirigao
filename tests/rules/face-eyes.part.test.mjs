// 役割: 「形の決まり」の契約テスト。目の形（まぶた・まつ毛・光・白目・弓なりの目・つなぎ目）。目 1 種ずつで合否が出る。
//   単体で測る（*.part）: パーツを足すと、新しい番号も自動で対象に入る。名前の後ろの［F◯］は、防いでいる失敗の番号
// 使い方: node --test tests/rules/face-eyes.part.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { raster } from '../../src/audit/auditPaint.ts';
import { eye, EYE_NAMES } from '../../src/core/features.ts';
import { dot as dotOf, fill as fillOf, line as lineOf, oval as ovalOf, pathPoints } from '../../src/core/geom.ts';
import { INK, WHITE } from '../../src/core/palette.ts';
import { colorsOf, corners, edges, every, lumps, P_RES, P_SIZE, partArea, ringOf } from './lib/face-paint.mjs';
import { BOW_EYES, LASH_EYES } from './lib/face-tags.mjs';

const both2 = (e) => [e.r, ...(e.l ? [e.l] : [])];

/** 目の本体から はなれた線は、本体の この割合の面積まで（二重の細い線だけ。太いと まゆが もう1組あるように見える） */
const EYE_APART = 0.15;

/** まつ毛・アイラインの先: いちばん遠い点から 0.6 の中にある 墨の面積（同じ太さの棒は 0.6 前後・先の細い毛は 0.3 未満） */
const LASH_TIP = 0.4;

/** 目の丸 (0, 0.5) から これより外へ出ている物を、まつ毛・まぶたの先として見る */
const LASH_FROM = 3.9;

function eyeFlaws(shapes) {
  const top = colorsOf(shapes);
  const found = [];
  const parts = lumps(top.map((c) => c !== null));
  const apart = parts.slice(1).reduce((n, p) => n + p.length, 0) / parts[0].length;
  if (apart > EYE_APART) found.push(`目から はなれた線が 大きい（本体の ${apart.toFixed(2)} 倍）`);
  // 丸のある目だけ、先の太さを見る（丸の無い目＝にっこり・ほそ目 などは、線そのものが 目）
  if (shapes.filter((sh) => sh.f === INK || sh.s === INK).length > 1 && shapes.some((sh) => sh.k !== 'p' && sh.f === INK)) {
    const at = (q) => [((q % P_SIZE) + 0.5) / P_RES - 10, (Math.floor(q / P_SIZE) + 0.5) / P_RES - 10];
    const ink = parts[0].map(at);
    const far = ink.reduce((a, b) => (Math.hypot(b[0], b[1] - 0.5) > Math.hypot(a[0], a[1] - 0.5) ? b : a));
    if (Math.hypot(far[0], far[1] - 0.5) > LASH_FROM) {
      const area = ink.filter(([x, y]) => Math.hypot(x - far[0], y - far[1]) < 0.6).length / P_RES ** 2;
      if (area > LASH_TIP) found.push(`まつ毛の先が 太い（${area.toFixed(2)}）`);
    }
  }
  return found;
}

test('顔①まぶた・まつ毛・アイラインは、目に くっついている・先が細い（目の全部。はなれてよいのは 二重の細い線だけ）［F251］', () => {
  for (const kind of every('eye')) for (const shapes of both2(eye(kind))) assert.deepEqual(eyeFlaws(shapes), [], `目 ${kind} ${EYE_NAMES[kind]}`);
});

test('検査が効いている 顔①: 丸に 棒を刺した まつ毛・目から はなれて浮いた 太いアイラインは出る［F251］', () => {
  assert.match(eyeFlaws([dotOf(0, 0, 2.6, INK), lineOf('M1.9 -1.9 L4.1 -3.5', INK, 1.2)]).join(), /先が 太い/);
  assert.match(eyeFlaws([dotOf(0, 0.7, 2.4, INK), lineOf('M-3.4 -1.4 Q0.2 -5 3.4 -1.8', INK, 1.6)]).join(), /はなれた線/);
});

/** 目の光（影を付けない白い丸）の 横の位置。左の目は 左右反転して描くので、画面での向きに直す */
const glints = (e) => [e.r, (e.l ?? e.r)].map((shapes, i) => shapes.filter((sh) => sh.f === WHITE && sh.lift === 0).map((sh) => (i ? -sh.x : sh.x)));

test('顔②目の光は、両目とも 画面の同じ側に付く（より目に見えない）［F254］', () => {
  let n = 0;
  for (const kind of every('eye')) {
    const [r, l] = glints(eye(kind));
    assert.deepEqual(l, r, `目 ${kind} ${EYE_NAMES[kind]}`);
    n += r.length;
  }
  assert.ok(n >= 4, `光のある目が 少ない（${n}）`);
  // 検査が効いている: 右の目を そのまま左右反転して使うと、光が 逆の側に付く
  const [r, l] = glints({ r: [dotOf(0, 0, 3.5, INK), { ...dotOf(-1.1, -1.2, 1, WHITE), lift: 0 }] });
  assert.notDeepEqual(l, r);
});

/** 白目のある目で、墨の線が ぐるりと囲んでよい割合（上まぶたの分だけ） */
const RING_MAX = 0.6;

const whiteRing = (shapes) => {
  const top = colorsOf(shapes);
  const white = top.filter((c) => c === WHITE).length / top.filter((c) => c !== null).length;
  return white > 0.15 ? ringOf(top, INK) : 0;
};

test('顔③白目を 黒い輪で囲まない（的・ふくろうの目に見えない）［F256］', () => {
  let n = 0;
  for (const kind of every('eye')) for (const shapes of both2(eye(kind))) {
    const ring = whiteRing(shapes);
    if (shapes.some((sh) => sh.f === WHITE && sh.lift !== 0)) n++;
    assert.ok(ring <= RING_MAX, `目 ${kind} ${EYE_NAMES[kind]}: 墨の線が ${(ring * 100).toFixed(0)}% を囲む`);
  }
  assert.ok(n >= 4, `白目のある目が 少ない（${n}）`);
  assert.ok(whiteRing([{ k: 'c', x: 0, y: 0, r: 3.5, f: WHITE, s: INK, w: 1.2 }, dotOf(0, 0, 1.8, INK)]) > 0.95, '検査が効いている: 三重の輪は出る');
});

/** 笑った目の 下の辺が、まん中で 左右のはしより どれだけ上がっているか */
const lift2 = (shapes) => {
  const cols = edges(colorsOf(shapes));
  const mid = cols[cols.length >> 1];
  return Math.max(...cols.map((c) => c[2])) - mid[2];
};

test('顔④笑った目（にっこり・ほほえみ）の 下の辺は、上へ弓なりに ふくらむ［F257］', () => {
  for (const name of ['にっこり', 'ほほえみ']) {
    const up = lift2(eye(EYE_NAMES.indexOf(name)).r);
    assert.ok(up >= 1, `${name}: まん中の上がりが ${up.toFixed(2)}`);
  }
  assert.ok(lift2([fillOf('M-3 1 A3 3 0 0 1 3 1 Z', INK), lineOf('M-3 1 H3', INK, 1)]) < 0.2, '検査が効いている: 下が まっすぐの半円は出る');
});

/** 点の目（丸・だ円の黒目だけの目）の いちばん小さい広さ。これより小さいと、うつろに見える */
const DOT_MIN = 10;

/** 笑った目（弓なりの紙）の、いちばん厚い所 */
const SMILE_MAX = 2.4;

const thickest = (shapes) => {
  const top = colorsOf(shapes);
  return Math.max(...Array.from({ length: P_SIZE }, (_, x) => { let c = 0; for (let y = 0; y < P_SIZE; y++) if (top[y * P_SIZE + x]) c++; return c; })) / P_RES;
};

test('顔⑩点の目は 小さすぎない・笑った目は 細い・よこ目の白目に まぶたの線・ふたえの線は すける・ふせ目の まつ毛は 弧と ひとつながり［F255］', () => {
  const round = every('eye').filter((kind) => { const [first, ...rest] = eye(kind).r; return first.k !== 'p' && first.f === INK && rest.every((sh) => sh.f === WHITE); });
  assert.ok(round.length >= 5);
  for (const kind of round) assert.ok(partArea(eye(kind).r) > DOT_MIN, `目 ${kind} ${EYE_NAMES[kind]}: ${partArea(eye(kind).r).toFixed(1)}`);
  assert.ok(partArea([dotOf(0, 0, 1.5, INK)]) < DOT_MIN * 0.95, '反例: 小さすぎる点');
  assert.ok(thickest(eye(EYE_NAMES.indexOf('ほほえみ')).r) < SMILE_MAX, `ほほえみの厚さ ${thickest(eye(EYE_NAMES.indexOf('ほほえみ')).r)}`);
  assert.ok(thickest([fillOf('M-3.4 1.6 C-2.8 -4 2.8 -4 3.4 1.6 Q0 0.6 -3.4 1.6 Z', INK)]) > SMILE_MAX * 1.05, '反例: かまぼこ');
  // 白目の 上のふちは、左右の どちらの目も 墨の線
  const lidded = (shapes) => { const top = colorsOf(shapes); let hit = 0; for (let x = -2; x <= 2; x++) { const col = Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + (x + 10) * P_RES]); if (col.find((c) => c !== null) === INK) hit++; } return hit === 5; };
  for (const side of both2(eye(EYE_NAMES.indexOf('よこ目')))) assert.ok(lidded(side));
  assert.ok(!lidded([ovalOf(0, 0, 3.9, 3.3, WHITE), ovalOf(1, 0, 2.2, 2.05, INK)]), '反例: 線の無い白目');
  // ふたえ: 黒い線を まぶたの上に もう1本 重ねない（はなれた線は すかす）
  const black = (shapes) => lumps(colorsOf(shapes.filter((sh) => sh.o === undefined)).map((c) => c === INK)).length;
  assert.equal(black(eye(EYE_NAMES.indexOf('ふたえ')).r), 1);
  assert.equal(black([dotOf(0, 0.5, 2.4, INK), lineOf('M-2.4 -3.3 Q0.4 -5.1 3 -3.1', INK, 0.45)]), 2, '反例: 黒い ふたえの線');
  assert.equal(black(eye(EYE_NAMES.indexOf('ふせ目')).r), 1);
});

/** 横 x の所の 紙の厚み（いちばん上〜いちばん下の、色のある長さ） */
const thickAt = (shapes, x) => { const top = colorsOf(shapes); let c = 0; for (let y = 0; y < P_SIZE; y++) if (top[y * P_SIZE + Math.floor((x + 10) * P_RES)]) c++; return c / P_RES; };

/** まぶたと まつ毛の つなぎ目の くぼみの 上限（度）・目じりへ のびる線の、目の丸の外（x 3.3）での 厚みの上限 */
const LASH_DENT = 75;
const WING_MAX = 1.1;

test('顔⑬まつ毛・アイラインの まぶたは 1枚の なめらかな紙（つなぎ目に V の くぼみが 無い）・アイラインの 目じりは 細い［F252］', () => {
  const flaws = (shapes) => {
    const lid = shapes.at(-1).d;
    return [(lid.match(/M/g) ?? []).length > 1 && '別の紙を 重ねた つなぎ目', corners(lid, ([x]) => x > 1).dent > LASH_DENT && 'V の くぼみ'].filter(Boolean);
  };
  for (const kind of LASH_EYES) assert.deepEqual(flaws(eye(kind).r), [], `目 ${kind} ${EYE_NAMES[kind]}: ${corners(eye(kind).r.at(-1).d, ([x]) => x > 1).dent.toFixed(0)}`);
  assert.deepEqual(flaws([fillOf('M-3 -1 L2.4 -2.6 L2.8 -4 L2.9 -1 Z M2.1 -2.1 Q3.7 -2 4.8 -2.9 Q4.5 -1.1 2.9 -1 Z', INK)]), ['別の紙を 重ねた つなぎ目']);
  assert.deepEqual(flaws([fillOf('M-3 -1 L0.3 -3 L2.9 -2 L3.2 -4.4 L3.6 -1 Z', INK)]), ['V の くぼみ']);
  assert.ok(thickAt(eye(18).r, 3.3) < WING_MAX, `目じりの厚み ${thickAt(eye(18).r, 3.3).toFixed(2)}`);
  assert.ok(thickAt([dotOf(0, 0.5, 2.4, INK), fillOf('M-3.4 -0.9 Q-1.7 -3.2 0.2 -3.2 Q1.7 -3.1 2.9 -2.7 Q4.2 -2.4 5.6 -3 Q4.6 -0.9 2.7 -0.8 Q1.6 -1.6 0.3 -1.6 Q-1.7 -1.7 -3.4 -0.9 Z', INK)], 3.3) > WING_MAX * 1.3, '反例: 目じりが 太い かたまり');
});

test('顔⑭弓なりの目（にっこり・とじた目・ウインク）は、まん中が太く はしが細い。にっこりは ほほえみより 山が高い［F257・F258］', () => {
  /** 弓の [まん中の厚み ÷ はしの近くの厚み（弧に直角）, 山の高さ ÷ はば] */
  const bowOf = (shapes) => {
    const cols = edges(colorsOf(shapes));
    const mid = cols[cols.length >> 1];
    const k = Math.floor(cols.length * 0.12);
    const [a, b] = [cols[k], cols[k + 8]];
    const lean = Math.atan2(Math.abs((a[1] + a[2] - b[1] - b[2]) / 2), b[0] - a[0]);
    const all = cols.flatMap((c) => [c[1], c[2]]);
    return [(mid[2] - mid[1]) / ((a[2] - a[1]) * Math.cos(lean)), (Math.max(...all) - Math.min(...all)) / (cols.at(-1)[0] - cols[0][0])];
  };
  for (const shapes of BOW_EYES.map((kind) => eye(kind).r)) assert.ok(bowOf(shapes)[0] > 1.25, `${bowOf(shapes)}`);
  assert.ok(bowOf([lineOf('M-3.2 1.1 Q0 -3.3 3.2 1.1', INK, 1.8)])[0] < 1.25 * 0.95, `反例: 太さの変わらない線 ${bowOf([lineOf('M-3.2 1.1 Q0 -3.3 3.2 1.1', INK, 1.8)])}`);
  assert.ok(bowOf(eye(5).r)[1] > bowOf(eye(11).r)[1] * 1.25, `${bowOf(eye(5).r)[1]} / ${bowOf(eye(11).r)[1]}`);
});

test('顔⑮丸い白目には、いつも 上まぶたの線がある（白い丸と 黒い丸だけの ボタン・シールに見えない）・ねむそうの 黒目は 丸のまま まぶたの下へ もぐる［F256］', () => {
  const lidded = (shapes) => { const top = colorsOf(shapes); return [-2, -1, 0, 1, 2].every((x) => Array.from({ length: P_SIZE }, (_, y) => top[y * P_SIZE + (x + 10) * P_RES]).find((c) => c !== null) === INK); };
  let n = 0;
  for (const kind of every('eye')) for (const side of both2(eye(kind))) if (side[0].f === WHITE) { n++; assert.ok(lidded(side), `目 ${kind} ${EYE_NAMES[kind]}`); }
  assert.ok(n >= 6, `白目のある目が 少ない（${n}）`);
  assert.ok(!lidded([ovalOf(0, 0, 3.9, 3.3, WHITE), ovalOf(0, 0, 2.95, 2.5, INK)]), '反例: まぶたの無い まんまる');
  /** 目がしら側の、まぶたの はしから 黒目までの 段（まぶたの はしの x と、その 1 下の 紙のはしの差） */
  const step = (shapes) => { const top = colorsOf(shapes); const left = (y) => { for (let x = 0; x < P_SIZE; x++) if (top[Math.floor((y + 10) * P_RES) * P_SIZE + x]) return x / P_RES - 10; return 10; }; return left(0.5) - Math.min(left(-0.6), left(-0.9), left(-0.3)); };
  assert.ok(step(eye(10).r) < 0.6, `${step(eye(10).r).toFixed(2)}`);
  assert.ok(step([fillOf('M-2.7 -0.8 Q0.2 -1.2 2.7 0.1 C2.5 2 1.4 2.9 0 2.9 C-1.6 2.9 -2.7 1.6 -2.7 -0.8 Z', INK), fillOf('M-3.6 -0.5 C-1.6 -2 1.8 -1.7 3.8 0.9 C1.6 -0.2 -1 -0.6 -3.6 -0.5 Z', INK)]) > 0.6 * 1.2, '反例: 目がしら側へ 突き出した まぶた');
});

test('顔⑳ねむそうの まぶたは ほぼ水平・たれ目の まぶたは 目じりが はっきり下がる（この 2つを 見分けられる）［F258］', () => {
  /** 目じりの先 − 目がしらの先 の 高さの差（正 = 目じりが 下がる） */
  const droop = (shapes) => { const c = edges(colorsOf(shapes)); const mid = ([, a, b]) => (a + b) / 2; return mid(c.at(-3)) - mid(c[2]); };
  assert.ok(droop(eye(10).r) < 0.6, `ねむそう ${droop(eye(10).r).toFixed(2)}`);
  assert.ok(droop(eye(13).r) > 0.85, `たれ目 ${droop(eye(13).r).toFixed(2)}`);
  const old = [fillOf('M-2.2 -0.7 A2.5 2.5 0 1 0 2.45 0 Q0.2 -1.2 -2.2 -0.7 Z', INK), fillOf('M-2.9 -0.5 C-1.4 -2 1.8 -1.7 3.8 0.9 C1.6 -0.2 -0.6 -0.7 -2.9 -0.5 Z', INK)];
  assert.ok(droop(old) > 0.6 * 1.5, `反例: 目じりの下がった ねむそう ${droop(old).toFixed(2)}`);
});

test('顔㉑閉じた 弓なりの目は 細い（ほかの目の線と 太さが そろう。太いと、口が 3つに見える）［F257］', () => {
  for (const shapes of BOW_EYES.map((kind) => eye(kind).r)) assert.ok(thickest(shapes) < 1.95, `${thickest(shapes)}`);
  const old = ['M-3.2 1.05 C-2.2 -2.6 2.2 -2.6 3.2 1.05 C1.9 -1.4 -1.9 -1.4 -3.2 1.05 Z', 'M-3.3 -0.5 C-2.1 2.6 2.1 2.6 3.3 -0.5 C2 1.3 -2 1.3 -3.3 -0.5 Z'].map((d) => [{ k: 'p', d, f: INK, s: INK, w: 1.05 }]);
  for (const shapes of old) assert.ok(thickest(shapes) > 1.95 * 1.05, `反例: 太い弓 ${thickest(shapes)}`);
});
const SEAM_MAX = 0.7; // つなぎ目が 紙のふちどうしだけで 合っている長さ

test('顔㉜目の 同じ色の紙どうしは、深く重ねて つなぐ（ふちと ふちを ぴったり合わせない。小さく描いたとき つなぎ目に 明るい横すじが 出る。目の全部）［F253］', () => {
  const RES_E = 40;
  const BOX_E = { x: -7, y: -7, span: 14 };
  const W = BOX_E.span * RES_E;
  const AROUND = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * 0.05, Math.sin((k * Math.PI) / 4) * 0.05]);
  /** 同じ色の紙の中を通る ふちのうち、どの 1枚の紙も まわり 0.05 を おおっていない所が、続く長さの いちばん長い物（ふちが ななめに 交わる所の 短い くさびは 残ってよい） */
  const seamLength = (shapes) => {
    const inks = shapes.filter((sh) => sh.f === INK || sh.s === INK);
    const masks = inks.map((sh) => raster([sh], undefined, RES_E, BOX_E));
    const on = (m, x, y) => m[Math.floor((y - BOX_E.y) * RES_E) * W + Math.floor((x - BOX_E.x) * RES_E)];
    let [run, long] = [0, 0];
    inks.forEach((sh) => {
      if (sh.k !== 'p' || !sh.f || sh.f === 'none' || (sh.s && sh.s !== 'none')) return;
      for (const loop of pathPoints(sh.d, 60)) loop.forEach(([ax, ay], k) => {
        const [bx, by] = loop[(k + 1) % loop.length];
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.ceil(len / 0.05));
        for (let t = 0; t < n; t++) {
          const [x, y] = [ax + ((bx - ax) * (t + 0.5)) / n, ay + ((by - ay) * (t + 0.5)) / n];
          const all = AROUND.every(([dx, dy]) => masks.some((m) => on(m, x + dx, y + dy)));
          const bare = all && !masks.some((m) => AROUND.every(([dx, dy]) => on(m, x + dx, y + dy)));
          run = bare ? run + len / n : 0;
          long = Math.max(long, run);
        }
      });
    });
    return long;
  };
  for (const kind of every('eye').slice(1)) assert.ok(seamLength(eye(kind).r) < SEAM_MAX, `目 ${kind} ${EYE_NAMES[kind]}: ${seamLength(eye(kind).r).toFixed(2)}`);
  const old = [fillOf('M-2.35 -0.35 A2.5 2.5 0 1 0 2.35 -0.35 Z', INK), fillOf('M-3.2 -0.35 C-1.6 -1.1 1.6 -1.15 3.8 0.05 C2 -0.3 -1 -0.35 -3.2 -0.35 Z', INK)];
  assert.ok(seamLength(old) > SEAM_MAX * 1.5, `反例: ふちを合わせた まぶた ${seamLength(old).toFixed(2)}`);
});
