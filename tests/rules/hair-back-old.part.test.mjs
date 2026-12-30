// 役割: うしろ髪 1〜27 の検査の反例（直す前の形で落ちる）
//   part ＝ パーツ1つと標準の相手だけで合否が出る。テスト名の頭の F◯ は、過去の失敗の番号
// 入出力: なし（node --test tests/rules/hair-back-old.part.test.mjs）
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paint } from '../../src/audit/auditPaint.ts';
import { BASE } from '../../src/core/code.ts';
import { faceArt } from '../../src/core/draw.ts';
import { CAP, RES, backFace, paper, paperPair, plainFace, rehair } from './lib/hairBase.mjs';
import { DOUBLE_EDGE, HEM_STEP, HEM_UNDER, WISP_OUT, afroOrPerm, curlFaults, cutAtFrame, doubleEdge, earStubs, hemStep, seamSide, sideTieFaults, underSide, wispOut } from './lib/hairHem.mjs';
import { BACK9_SEAT_MAX, BACK9_seat, FLAT_TIP, RIM_TOP, TONE_MAX, bluntness, hemInside, lowOf, napeTips, rimIn, swapJoin, toneStep } from './lib/hairSeat.mjs';
import { FLARE_MAX, TAIL_LOW, braidFaults, gapInside, napeFaults, napeFlare, overHat, rootFaults, swirlOf, tailEnd, tieFaults, tipsOf } from './lib/hairTied.mjs';

test('F88・F92・F93・F95・F96・F110・F111・F112・F186｜検査が効いている うしろ髪 1〜9: 直す前の形（結び目の無い短い束・耳の下から出る束・丸の列・無地の丸・外へ開く三角・二重の切り口・頭の外の後れ毛）は、どれも出る', () => {
  // 反例は、ここに書いた 変わらない形で組む（本物の うしろ髪の紙を 小道具にしない）
  const ears = paperPair('M72 26 C76 21 86 20 91 28 C95 36 94 48 87 68 C85 56 84 44 80 36 C78 30 74 30 72 26 Z');
  const droopy = rehair(plainFace(), { hairBehind: [CAP], hairTail: ears });
  assert.ok(tieFaults(droopy, 2).some((f) => /0 個/.test(f)));
  assert.ok(tailEnd(droopy, 'hairTail') < TAIL_LOW, `${tailEnd(droopy, 'hairTail')}`);
  const cheekTails = paperPair('M68 58 L78 56 C81 68 80 86 74 97 C71 88 73 76 68 70 Z');
  assert.equal(napeFaults(rehair(plainFace(), { hairBehind: [CAP], hairShoulder: cheekTails })).length, 2);
  // 帽子の山の横に つき出す束
  const capped = faceArt({ ...BASE, front: 3, back: 10, hat: 1 });
  assert.ok(overHat(rehair(capped, { hairBehind: [CAP], hairTail: ears })) > 5);
  // 丸の列
  const beads = Array.from({ length: 5 }, (_, i) => ({ k: 'e', x: 75, y: 68 + 6 * i, rx: 4.5, ry: 4, rot: i % 2 ? 12 : -12, f: '#674835' }));
  const t = plainFace().groups.find((g) => g.key === 'hairBehind').t;
  assert.ok(braidFaults(beads, t).filter((f) => /丸い/.test(f)).length === 5, braidFaults(beads, t).join(' / '));
  // 無地の丸
  assert.equal(swirlOf(rehair(plainFace(), { hairBehind: [CAP, { k: 'c', x: 29, y: 16.8, r: 7.8, f: '#674835' }, { k: 'c', x: 71, y: 16.8, r: 7.8, f: '#674835' }] })), 0);
  // 外へ開く三角
  assert.ok(napeFlare(rehair(plainFace({ back: 1 }), { hairBehind: [CAP, ...paperPair('M62 58 L69 60 L74 66 L79 75 L68 72 L64 66 Z')] })) > FLARE_MAX * 2);
  // 横の髪より 下に のぞく うしろの紙
  const twice = rehair(plainFace({ back: 2 }), { hairBehind: [paper('M50 16.5 C67 16.5 79.5 28 79.2 43 C79.6 52 79 60 76 67 L24 67 C21 60 20.4 52 20.8 43 C20.5 28 33 16.5 50 16.5 Z')], hairOver: paperPair('M79.2 43 C79.8 52 79 59 76.2 64 L70.8 64 L69.4 44 Z') });
  const bare = { ...twice, groups: twice.groups.filter((g) => g.key !== 'hairFrontFree') }; // つなぎの紙（前髪がわ）で かくれない形で見る
  assert.ok(doubleEdge(bare) > DOUBLE_EDGE * 2, `${doubleEdge(bare)}`);
  // 頭の外に ぶら下がる 後れ毛
  assert.ok(wispOut(rehair(plainFace(), { hairBehind: [CAP], hairOver: paperPair('M78 42 L81 42 L82 56 L80.2 66 L79 56 Z') })) > WISP_OUT);
});

const tuckOut = (art) => {
  const p = paint(art, RES);
  const at = (key) => p.masks[p.keys.indexOf(key)];
  const [over, behind] = [at('hairOver'), at('hairBehind')];
  return over.reduce((n, v, q) => n + (v && !behind[q] ? 1 : 0), 0) / RES ** 2;
};
test('F93・F94・F111・F114・F115・F117・F119・F121｜検査が効いている うしろ髪 11〜19: 直す前の形（根もとが いちばん太い 1本先の束・頭から はなれた束・枠のはしで終わる毛先・段のある すそ・外の すじ・耳の外で とがる束・耳たぶに 付く 結び目・首の横で 結ぶ サイドポニー・同じ山の列）は、どれも出る', () => {
  const art = backFace({ back: 12 });
  const t = art.groups.find((g) => g.key === 'hairBehind').t;
  const thick = 'M76 44 L88 44 C92 52 91 66 89 74 C88 82 87 88 86 92 C83 82 78 60 76 44 Z';
  assert.match(rootFaults({ strand: paper(thick), knot: { k: 'c', x: 82, y: 46, r: 0.4, f: '#000' }, t }).join(), /もう太い/);
  assert.equal(tipsOf({ strand: paper(thick), t }), 1);
  const side = 'M79 43 C81 56 80 72 79 84 L70 84 L69 44 Z';
  assert.ok(gapInside(rehair(art, { hairBehind: [CAP], hairOver: [...paperPair(side), ...paperPair('M86 24 C94 24 96 50 90 66 C86 60 84 40 86 24 Z')] })) > 20);
  assert.ok(cutAtFrame(rehair(art, { hairBehind: [CAP], hairShoulder: paperPair('M70 60 L76 60 L74 96 Z') })));
  const bob = (sideLow, backLow) => rehair(art, { hairBehind: [CAP, paper(`M20.8 43 L79.2 43 L78.6 ${backLow} L21.4 ${backLow} Z`)], hairOver: paperPair(`M79.2 43 L79.2 ${sideLow} L68.4 ${sideLow} L69.4 44 Z`) });
  assert.ok(underSide(bob(74, 74)) <= HEM_UNDER);
  assert.ok(underSide(bob(72, 76)) > 5 && hemStep(bob(76, 72)) > HEM_STEP * 2);
  assert.ok(seamSide(rehair(art, { hairBehind: [CAP, paper('M19 43 L81 43 L82 96 L18 96 Z')], hairOver: paperPair('M79 43 L79 90 L70 90 L69.4 44 Z') })) > 10);
  assert.ok(tuckOut(rehair(art, { hairBehind: [CAP], hairOver: paperPair('M72 44 C82 42 86 50 84 62 C80 56 76 50 72 44 Z') })) > 5);
  const lobe = rehair(art, { hairBehind: [CAP], hairShoulder: [paper('M80 54 C90 56 90 76 86 88 C82 76 80 64 80 54 Z'), { k: 'p', d: 'M80 54 Q81 57 80.6 60', s: '#888888', w: 2.4 }] });
  assert.match(sideTieFaults(lobe).join(), /耳たぶに くっつく/);
  assert.deepEqual(curlFaults([7, 7.4, 7.2], 0).length, 2);
  assert.equal(earStubs(rehair(art, { hairBehind: [CAP], hairOver: paperPair('M69.4 43.6 C75 43.4 79.4 46 80.4 52 L79.4 56 C78 50 74 46.6 69.4 46.8 Z') })), 2);
  assert.match(sideTieFaults(rehair(art, { hairBehind: [CAP, paper('M32 56 L68 56 L62 84 L38 84 Z')], hairShoulder: [paper('M66 72 C80 74 80 88 74 92 C68 86 68 80 64 76 Z'), { k: 'p', d: 'M65 72 Q67 74 70 75.6', s: '#888888', w: 2.4 }] })).join(), /耳の高さに 無い.*頭の横に 無い.*顔の うしろから/, '反例: 直す前（首の 横で 結び、肩の 前へ 下ろす。ひとつ結びと 同じ）');
  // 直す前の アフロ: 16 山・うずつき・パーマと ほぼ同じ大きさ
  const cloud = `M12 45 ${Array.from({ length: 12 }, (_, k) => `A7 7 0 0 1 ${(50 - 37 * Math.cos((Math.PI * (k + 1)) / 12)).toFixed(1)} ${(45 - 31 * Math.sin((Math.PI * (k + 1)) / 12)).toFixed(1)}`).join(' ')} Z`;
  assert.match(afroOrPerm(rehair(art, { hairBehind: [paper(cloud), { k: 'p', d: 'M40 20 Q44 18 46 22', s: '#888888', w: 1 }] }), backFace({ back: 19 })).join(), /大きな玉.*変わらない.*うずが 見える/);
});

const OLD_JOIN = 'M79.2 36 C79.5 38.4 79.6 40.8 79.6 43 C79.9 46 79.9 50 79.3 53 C78.8 55 78 56.8 76.6 58 C75.6 57.6 74.4 56.8 73.6 55.4 C72.8 53.8 72.3 52 72.1 50 C75.4 47.6 78 42.6 79.2 36 Z';
const shortJoin = (art) => swapJoin(art, OLD_JOIN);
test('F59・F97・F110・F111・F116・F125｜検査が効いている うしろ髪 22〜27: 直す前の形（頭に めりこんだ 玉・耳の高さで 手前に のる ちがう色の束・頭の横の とちゅうから 始まる 横の髪・すその 濃い三角・平らな 毛先・枠のすぐ上で 終わる 丸い先・1本の とがり）は、どれも出る', () => {
  const art = backFace({ back: 6 });
  const { t } = art.groups.find((g) => g.key === 'hairBehind');
  const sunk = BACK9_seat(rehair(faceArt({ ...BASE, back: 15, front: 3 }), { hairBehind: [CAP, { k: 'e', x: 50, y: 16, rx: 7.6, ry: 6.4, f: '#5f4231' }, { k: 'p', d: 'M46 13 L50 11.4 L54 13 Z', f: '#7a6050', lift: 0 }] }));
  assert.ok(sunk.seat > BACK9_SEAT_MAX * 1.05 && sunk.shown < 0.6, `頭に めりこんだ 玉 ${JSON.stringify(sunk)}`);
  const side = 'M79.2 43 L80 84 L71 84 L69.4 44 Z';
  const dark = paperPair('M69 45 L74 45 L76.4 60 L75 84 L69 84 Z').map((sh) => ({ ...sh, f: '#5a3d2e', s: '#5a3d2e' }));
  const own = art.groups.find((g) => g.key === 'hairFront').shapes[0].f;
  const light = paperPair(side).map((sh) => ({ ...sh, f: own, s: own }));
  // 直す前の形 = 耳の高さで 終わる 短い つなぎ ＋ その下に のぞく ちがう色の束。いまの 長い つなぎは、同じ束を おおって 出ない
  const stepped = rehair(art, { hairBehind: [CAP], hairOver: [...light, ...dark] });
  assert.ok(toneStep(shortJoin(stepped)) > TONE_MAX * 2, `${toneStep(shortJoin(stepped))}`);
  assert.ok(toneStep(stepped) <= TONE_MAX, `${toneStep(stepped)}`);
  assert.ok(rimIn(rehair(art, { hairBehind: [CAP], hairOver: light })).top > RIM_TOP);
  assert.ok(hemInside(rehair(art, { hairBehind: [CAP, paper('M24 60 L76 60 L68.6 68 L31.4 68 Z')], hairOver: paperPair('M79.2 43 L76.4 64 L70 67 L69.4 44 Z') })) > 1);
  assert.ok(bluntness(paper('M72 36 L84 60 L84 88 L80 92.6 L70 92.6 L72 84 Z'), t) > FLAT_TIP);
  assert.ok(lowOf(paper('M72 44 L76 90 L73 98.6 L70 90 Z'), t) < 108);
  assert.equal(napeTips(rehair(art, { hairBehind: [CAP], hairOver: paperPair('M66 58 L71 58 L69.6 85 Z') })), 1);
});
