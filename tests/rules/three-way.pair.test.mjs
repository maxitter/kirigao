// 役割: 3つのパーツが重なった時だけ起きた失敗の再発止め（2つずつの約束の すきまで見つかった物）
//   pair ＝ 前髪・うしろ髪・かぶり物・めがねを組にして、見張りの決まり（src/audit/audit.ts の V1〜V12）で見る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/three-way.pair.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../../src/audit/audit.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { soft } from '../../src/core/geom.ts';
import { tuftBeside } from '../../src/core/hairBack/buns.ts';
import { front as frontShapes, FRONT_NAMES, hasTop } from '../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../src/core/hats.ts';
import { HAT_SITS } from '../../src/core/pattern/wornData.ts';
import { every } from './lib/hairBase.mjs';

const flaws = (faces) => faces.flatMap((face) => check(faceArt({ ...BASE, ...face })).map((v) => `${JSON.stringify(face)} ${v.rule} ${v.detail}`));

test('F369｜はね毛のある前髪は、うしろ髪の全部 × かぶり物の全部で くずれない（玉をよけて回すのは、はね毛の紙だけ。前髪ごと傾けない）', () => {
  const tufted = every('front').filter((front) => frontShapes(front, '#000000').some((s) => s.tuft));
  assert.ok(tufted.length > 0);
  assert.deepEqual(flaws(tufted.flatMap((front) => every('back').flatMap((back) => every('hat').map((hat) => ({ front, back, hat }))))), []);
});

test('F369｜検査が効いている: 印の無い紙は、下敷きに入れない紙（o: 1）でも 回らない。はね毛の印の紙だけが 動く', () => {
  const paper = { ...soft('M40 10 L60 10 L60 20 Z', '#000000'), o: 1 };
  const [still, moved] = tuftBeside([paper, { ...paper, tuft: true }], 20);
  assert.deepEqual(still, paper);
  assert.notEqual(moved.d, paper.d);
});

const DEEP = every('hat').filter((hat) => HAT_SITS[hat] === 'deep');
/** 髪が低くて、かぶり物が頭にじかにのる前髪 */
const LOW = every('front').filter((front) => /なし|坊主|ツーブロック|ソフトモヒカン/.test(FRONT_NAMES[front]) || !hasTop(front));
test('F370｜深くかぶる帽子は、髪の低い頭で目がいちばん上でも、めがねを かくさない（帽子の全部 × めがねの全部）', () => {
  assert.deepEqual(flaws(LOW.flatMap((front) => DEEP.flatMap((hat) => every('glasses').map((glasses) => ({ front, hat, glasses, eyeY: 0 }))))), []);
});

test('F370｜検査が効いている: バケットハットを 1.6 下げると（直す前の深さ）、めがねが かくれる', () => {
  const art = faceArt({ ...BASE, front: 0, hat: HAT_NAMES.indexOf('バケットハット'), glasses: 6, eyeY: 0 });
  const low = { ...art, groups: art.groups.map((g) => (g.key === 'hat' ? { ...g, t: `translate(0 1.6) ${g.t}` } : g)) };
  assert.ok(check(low).some((v) => v.rule === 'V5'));
});
