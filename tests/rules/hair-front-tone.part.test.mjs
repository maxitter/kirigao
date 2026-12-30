// 役割: 毛束の明るさのかたより・生えぎわのふち・すける前髪
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-front-tone.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint, raster } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { frontFlow } from '../../src/core/hairFlow.ts';
import { FRONT_NAMES, front } from '../../src/core/hairFront.ts';
import { RES, TONE_C, TONE_L, dressFront, every, lightOf } from './lib/hairBase.mjs';
import { tagged } from './lib/hairTags.mjs';

/** 前髪B: 左右で 髪の明るさ（明るさの違う紙が 見えている割合）が ちがってよい幅。分けて 片側へ流す髪は、流れが 左右で ちがうので 見ない */
const LEAN_MAX = 0.2;
const ONE_WAY_FRONTS = tagged('front', 'oneWay');
/** 見えている前髪の 平均の明るさ（0〜1）を、左半分・右半分で 測って、差を返す */
const toneLeanOf = (kind, flow, base) => {
  const art = faceArt({ ...BASE, front: kind, back: 0 });
  const p = paint(art, RES);
  const list = { hairFront: base, hairFrontFlow: flow.on, hairFrontFree: flow.free };
  const tone = {};
  for (const [key, shapes] of Object.entries(list)) {
    const g = art.groups.find((x) => x.key === key);
    tone[key] = new Float32Array(p.size ** 2).fill(-1);
    if (!g) continue;
    for (const sh of shapes) {
      const mask = raster([sh], g.t, RES);
      const light = lightOf(sh.f ?? sh.s);
      for (let i = 0; i < mask.length; i++) if (mask[i]) tone[key][i] = light;
    }
  }
  const [sum, n] = [[0, 0], [0, 0]];
  for (let i = 0; i < p.top.length; i++) {
    const key = p.top[i] < 0 ? '' : p.keys[p.top[i]];
    if (!(key in tone) || tone[key][i] < 0) continue;
    const half = i % p.size < p.size / 2 ? 0 : 1;
    sum[half] += tone[key][i];
    n[half]++;
  }
  return n[0] && n[1] ? Math.abs(sum[0] / n[0] - sum[1] / n[1]) : 0;
};
test('F19｜前髪B: 毛束の明るさが 左右で かたよらない（片側へ流す髪のほかの 前髪の全部）', () => {
  const bad = [];
  for (const kind of every('front')) {
    if (ONE_WAY_FRONTS.includes(kind)) continue;
    const lean = toneLeanOf(kind, frontFlow(kind, TONE_C, TONE_L), front(kind, TONE_C, TONE_L));
    if (lean > LEAN_MAX) bad.push(`${FRONT_NAMES[kind]}（front ${kind}）: 左右の明るさの差 ${lean.toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});

test('F19｜検査が効いている 前髪B: 右半分だけに 明るい毛束を置いた髪は、かたよりとして出る。左右に置けば 出ない', () => {
  const strand = (x) => ({ k: 'p', d: `M${x} 14 H${x + 7} V44 H${x} Z`, f: TONE_L });
  const base = front(3, TONE_C, TONE_L);
  assert.ok(toneLeanOf(3, { on: [], free: [strand(52), strand(60), strand(68)] }, base) > LEAN_MAX * 1.5);
  assert.ok(toneLeanOf(3, { on: [], free: [strand(25), strand(41), strand(52), strand(68)] }, base) < LEAN_MAX / 2);
});

/** 前髪D: おでこを出す髪で、下敷き（土台より内がわに のぞく 細い帯）が 見えてよい面積（枠の座標の平方）。生えぎわを ぐるりと囲む 濃いふちに見えない */
const RIM_MAX = 12;
const SWEPT_BACK_FRONTS = tagged('front', 'openBrow');
const rimOf = (art) => {
  const p = paint(art, RES);
  const at = p.keys.indexOf('hairFill');
  return p.top.reduce((n, i) => n + (i === at ? 1 : 0), 0) / RES ** 2;
};
test('F20｜前髪D: おでこを出す髪（アップバング・オールバック・M字・おでこ広め・おでこ出し）は、生えぎわから 毛束が立ち上がる（同じ太さの 濃いふちで 囲まない）', () => {
  const bad = SWEPT_BACK_FRONTS.map((kind) => [kind, rimOf(faceArt({ ...BASE, front: kind, back: 0 }))]).filter(([, area]) => area > RIM_MAX);
  assert.deepEqual(bad.map(([kind, area]) => `${FRONT_NAMES[kind]}: ふちが ${area}□ 見える`), []);
});

test('F20｜検査が効いている 前髪D: 毛束を外した土台だけの絵では、生えぎわに ふちが 1周 見える', () => {
  const cap = { k: 'p', d: 'M50 14.6 C68 14.6 80 27 79.2 43 L72.8 43.6 C72 36 66 28.6 50 28.6 C34 28.6 28 36 27.2 43.6 L20.8 43 C20 27 32 14.6 50 14.6 Z', f: '#333333' };
  assert.ok(rimOf(dressFront([cap])) > RIM_MAX * 3, `ふち ${rimOf(dressFront([cap]))}`);
});

/** 前髪E: シースルーの すき間を見る高さ（枠の座標。髪の てっぺん 6・毛先 43 の 間で、下から 4 割より 上）・範囲・すき間の幅の下限・数の下限（額の まん中の 3〜4 本。前は 毛先の近くだけを 見て 5 本。まん中まで 開かない 三角の 切れこみでも 通っていた） */
const SHEER = { y: 28, from: 28, to: 72, wide: 0.9, count: 3 };
const sheerGaps = (art) => {
  const p = paint(art, RES);
  const head = p.keys.indexOf('head');
  let [gaps, run] = [0, 0];
  for (let x = SHEER.from * RES; x <= SHEER.to * RES; x++) {
    if (x < SHEER.to * RES && p.top[SHEER.y * RES * p.size + x] === head) run++;
    else {
      if (run / RES >= SHEER.wide) gaps++;
      run = 0;
    }
  }
  return gaps;
};
test('F21｜前髪E: シースルーは、細い毛束の間から おでこの肌が たてに すけて見える', () => {
  const n = sheerGaps(faceArt({ ...BASE, front: 12, back: 0, brow: 0 }));
  assert.ok(n >= SHEER.count, `すき間 ${n}`);
});

test('F21｜検査が効いている 前髪E: すき間の無い 板の前髪・下だけに 切れこみのある前髪は、すけて見えない', () => {
  const board = (notch) => ({ k: 'p', d: `M22 20 H78 V46 ${notch ? 'L66 46 L64 42 L62 46 L52 46 L50 42 L48 46 L38 46 L36 42 L34 46' : ''} H22 Z`, f: '#333333' });
  assert.ok(sheerGaps(dressFront([board(false)])) < SHEER.count);
  assert.ok(sheerGaps(dressFront([board(true)])) < SHEER.count);
});
