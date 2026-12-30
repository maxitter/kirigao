// 役割: 前髪と顔・耳の間の背景・もみあげの先・頭の輪郭・はね毛
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-gap.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { SHAPE_NAMES } from '../../src/core/base.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { pathPoints } from '../../src/core/geom.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { RES, TONE_C, dressFront, every } from './lib/hairBase.mjs';

/** 前髪A: 髪・顔・耳に 囲まれて のぞく背景の、よい面積の上限（枠の座標の平方。ふちの丸めの差だけ） */
const PEEK_MAX = 0.12;
/** 外へ つながっていない背景（髪と頭の すき間）の、いちばん大きな かたまりの面積 */
const peekOf = (art) => {
  const p = paint(art, RES);
  const N = p.size;
  const seen = new Uint8Array(N * N);
  const sweep = (from) => {
    const stack = [from];
    seen[from] = 1;
    let n = 0;
    while (stack.length) {
      const i = stack.pop();
      n++;
      const x = i % N;
      for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) {
        if (j < 0 || j >= N * N || seen[j] || p.top[j] >= 0) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    return n;
  };
  for (let k = 0; k < N; k++) for (const i of [k, (N - 1) * N + k, k * N, k * N + N - 1]) if (!seen[i] && p.top[i] < 0) sweep(i);
  let most = 0;
  for (let i = 0; i < N * N; i++) if (!seen[i] && p.top[i] < 0) most = Math.max(most, sweep(i));
  return most / RES ** 2;
};
test('F58｜前髪A: 髪と 顔・耳の間に、背景が のぞかない（前髪の全部 × 輪郭の全部 × 耳の全部。うしろ髪なし）', () => {
  const bad = [];
  for (const front of every('front')) {
    for (const shape of every('shape')) {
      for (const ear of every('ear')) {
        const area = peekOf(faceArt({ ...BASE, front, back: 0, shape, ear }));
        if (area > PEEK_MAX) bad.push(`${FRONT_NAMES[front]}（front ${front}）× ${SHAPE_NAMES[shape]} × 耳 ${ear}: 背景が ${area}□ のぞく`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('F58｜検査が効いている 前髪A: 生えぎわが 頭の紙の ふちより外を通る髪では、背景が 三日月形に のぞく。内がわを通れば のぞかない', () => {
  // もみあげは 顔の上（x 71）まで入れて、生えぎわの まん中だけを 頭の外へ 出す／出さない
  const band = (x, y) => ({ k: 'p', d: `M50 14 C70 14 81 27 80 50 L71 50 L71 41 C${x} 33 ${100 - (100 - x) * 1.12} ${y} 50 ${y} L50 14 Z M50 14 C30 14 19 27 20 50 L29 50 L29 41 C${100 - x} 33 ${(100 - x) * 1.12} ${y} 50 ${y} L50 14 Z`, f: '#333333' });
  assert.ok(peekOf(dressFront([band(76, 21)], { fillToo: false })) > PEEK_MAX * 4, `頭の外を通る生えぎわを 見のがす ${peekOf(dressFront([band(76, 21)], { fillToo: false }))}`);
  assert.equal(peekOf(dressFront([band(66, 30)], { fillToo: false })), 0);
});

/** 前髪C: もみあげを見る横の範囲（枠の座標。顔の紙の ふちから外）と 高さの範囲 */
const LOCK_FROM = 73.4;
const LOCK_ROWS = [44, 60];
/** もみあげの先が、同じ高さで いくつに割れているか（左右の多い方） */
const prongs = (art) => {
  const p = paint(art, RES);
  const hairs = p.keys.map((k) => k.startsWith('hair'));
  let most = 0;
  for (let y = LOCK_ROWS[0] * RES; y < LOCK_ROWS[1] * RES; y++) {
    for (const flipX of [false, true]) {
      let [runs, on] = [0, false];
      for (let x = Math.round(LOCK_FROM * RES); x < p.size; x++) {
        const i = p.top[y * p.size + (flipX ? p.size - 1 - x : x)];
        const hair = i >= 0 && hairs[i];
        if (hair && !on) runs++;
        on = hair;
      }
      most = Math.max(most, runs);
    }
  }
  return most;
};
test('F17｜前髪C: もみあげの先は 1つに まとまる（前髪の全部 × 輪郭の全部。土台の先と 下敷きの先が ずれて 2つに割れない）', () => {
  const bad = [];
  for (const front of every('front')) {
    for (const shape of every('shape')) {
      const n = prongs(faceArt({ ...BASE, front, back: 0, shape }));
      if (n > 1) bad.push(`${FRONT_NAMES[front]}（front ${front}）× ${SHAPE_NAMES[shape]}: もみあげの先が ${n} つ`);
    }
  }
  assert.deepEqual(bad, []);
});

test('F17｜検査が効いている 前髪C: とがった先の土台を、毛束で おおわずに 下敷きと重ねると、先が 2つに割れる', () => {
  const horn = { k: 'p', d: 'M50 16.5 C67 16.5 79.5 28 79.2 43 C79 47 78 50.5 76.6 52.6 C75.6 50 75.2 47 75.2 44 C74 36 66 29 50 29 C34 29 26 36 24.8 44 C24.8 47 24.4 50 23.4 52.6 C22 50.5 21 47 20.8 43 C20.5 28 33 16.5 50 16.5 Z', f: '#333333' };
  assert.equal(prongs(dressFront([horn])), 2);
  assert.equal(prongs(dressFront([horn], { fillToo: false })), 1);
});

/** 前髪F: 髪の上の輪郭で、となりの線分と 向きが変わってよい角度（度）。毛先を立てる髪（アップバング・つんつん・ソフトモヒカン）と 巻き毛は 見ない */
const TURN_MAX = 10;
const TIPPED_FRONTS = [13, 14, 18, 30];
const sharpest = (d) => {
  const pts = pathPoints(d, 20)[0].filter(([x, y], i, all) => i === 0 || Math.hypot(x - all[i - 1][0], y - all[i - 1][1]) > 0.05);
  // 閉じたパスの つなぎ目（始点）も見る
  if (Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.05) pts.pop();
  let most = 0;
  for (let i = 0; i < pts.length; i++) {
    const [a, b, c] = [pts[(i + pts.length - 1) % pts.length], pts[i], pts[(i + 1) % pts.length]];
    if (b[1] > 24 || Math.abs(b[0] - 50) > 27) continue;
    const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    most = Math.max(most, (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180) / Math.PI);
  }
  return most;
};
test('F23｜前髪F: 頭の上の輪郭は なめらか（分け目の立ち上がりで かくっと折れない）', () => {
  const bad = [];
  for (const kind of every('front')) {
    if (TIPPED_FRONTS.includes(kind)) continue;
    const base = front(kind, TONE_C).find((sh) => sh.k === 'p');
    if (base && sharpest(base.d) > TURN_MAX) bad.push(`${FRONT_NAMES[kind]}（front ${kind}）: ${sharpest(base.d).toFixed(0)}度 折れている`);
  }
  assert.deepEqual(bad, []);
});

test('F23｜検査が効いている 前髪F: ふくらみの始まりが まん中で折れた輪郭は 出る', () => {
  const bent = sharpest('M50 16 C56 13.6 66 14.6 72 20.5 C77.5 26 79.6 34 79.2 43 L20.8 43 C20.5 28 32 17 50 16 Z');
  const round = sharpest('M50 16.5 C67 16.5 79.5 28 79.2 43 L20.8 43 C20.5 28 33 16.5 50 16.5 Z');
  assert.ok(bent > TURN_MAX * 1.3 && round < TURN_MAX * 0.8, `折れた輪郭 ${bent}・なめらかな輪郭 ${round}`);
});

/** 前髪G: ぴょこの はね毛の、1本の幅の上限（枠の座標。前は 4〜5）。髪のてっぺんより 上に出た所で測る */
const HOOK_MAX = 2.6;
const HOOK_ROWS = [-3, 5.6];
const hookWidth = (art) => {
  const p = paint(art, RES, { x: 0, y: -10, span: 100 });
  const at = p.keys.indexOf('hairFront');
  let most = 0;
  for (let y = (HOOK_ROWS[0] + 10) * RES; y < (HOOK_ROWS[1] + 10) * RES; y++) {
    let run = 0;
    for (let x = 0; x < p.size; x++) {
      run = p.masks[at][Math.round(y) * p.size + x] ? run + 1 : 0;
      most = Math.max(most, run);
    }
  }
  return most / RES;
};
test('F24｜前髪G: ぴょこの はね毛は 細い（果物の へた・つのに見えない）。髪のてっぺんより 上に出ている', () => {
  const w = hookWidth(faceArt({ ...BASE, front: 23, back: 0 }));
  assert.ok(w > 0.4 && w <= HOOK_MAX, `はね毛の幅 ${w}`);
});

test('F24｜検査が効いている 前髪G: 太い はね毛は 出る', () => {
  assert.ok(hookWidth(dressFront([{ k: 'p', d: 'M48 20 C46.4 12.4 49.4 8 54.6 7.4 C52.6 10 52 13.4 53 20 Z', f: '#333333' }])) > HOOK_MAX);
});
