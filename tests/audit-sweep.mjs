// 役割: 「組み合わせの点検」（audit.test.mjs）の一部を受け持つスレッド。combos() の人を、at 番から hands 人おきに点検する。
// 入出力: workerData { at, hands, enforced（違反 0 件を守らせる決まり）, inners（めがねのふちの、内側への長さ） } → { seen, bad: 違反の文, faces: { '決まり/集合': 違反のある顔の数 } }
import assert from 'node:assert/strict';
import { parentPort, workerData } from 'node:worker_threads';
import { check, combos } from '../src/audit/audit.ts';
import { HEAD_SX, HEAD_SY, HEAD_T } from '../src/core/base.ts';
import { mole as moleOf } from '../src/core/details.ts';
import { EYE_S, faceArt, GLASS_DY, GLASS_S, layout } from '../src/core/draw.ts';

const { at: from, hands, enforced, inners } = workerData;
/** めがねの左右のふちが、顔の中心から はなれる量（draw.ts の NOSE_CLEAR と同じ値を、別に書いて見張る） */
const NOSE_GAP = 1.6;

/** 描いた位置が、layout の値のとおりか（余白のテストは layout の値で測るので、描く所が ずれていたら意味が無い）。層の置き方の文字列を、はじめから終わりまで読む（頭の座標 HEAD_T の中に、移動・回転・拡大が 1つずつ。ほかの変換が はさまっていたら 読めない） */
const PLACE = new RegExp(`^${HEAD_T.replace(/[().]/g, '\\$&')} translate\\(([-\\d.]+) ([-\\d.]+)\\) rotate\\(([-\\d.]+)\\) scale\\(([-\\d.]+) ([-\\d.]+)\\)$`);
const drawnAsLaidOut = (made, face, who) => {
  const L = layout(face);
  const at = (key) => {
    const g = made.groups.find((x) => x.key === key);
    if (!g) return null;
    const m = g.t?.match(PLACE);
    assert.ok(m, `${key} の置き方が読めない（${g.t}）: ${who}`);
    return m.slice(1).map(Number);
  };
  const same = (got, want, what) => assert.ok(Math.abs(got - want) < 0.006, `${what} が layout とちがう（描いた所 ${got}・layout ${want}）: ${who}`);
  const eyeS = L.eyeS * EYE_S;
  for (const [key, x, y, rot, sx, sy] of [['mouth', 50, L.mouthY, 0, L.mouthS, L.mouthS], ['nose', 50, L.noseY, 0, L.noseS, L.noseS], ['beardLip', 50, L.lipY, 0, 1, 1], ['eyeR', 50 + L.eyeDx, L.eyeY, L.eyeRot, eyeS, eyeS], ['eyeL', 50 - L.eyeDx, L.eyeY, -L.eyeRot, -eyeS, eyeS]]) {
    const got = at(key);
    if (!got) continue;
    same(got[0], x, `${key} の横の位置`);
    same(got[1], y, `${key} の高さ`);
    same(got[2], rot, `${key} の傾き`);
    same(got[3], sx, `${key} の横の大きさ`);
    same(got[4], sy, `${key} の縦の大きさ`);
  }
  assert.ok(at('mouth') && at('eyeR') && at('eyeL') && (!face.nose || at('nose')), `口・目・鼻の層が無い: ${who}`);
  const rim = at('glassesR');
  assert.equal(Boolean(rim), face.glasses > 0, `めがねの層: ${who}`);
  if (rim) {
    same(rim[1], L.eyeY + GLASS_DY, 'めがねの高さ');
    same(rim[4], GLASS_S / HEAD_SY, 'めがねの縦の大きさ');
    same(rim[3], GLASS_S / HEAD_SX, 'めがねの横の大きさ');
    same(rim[2], 0, 'めがねの傾き');
    assert.ok(rim[0] - 50 >= L.eyeDx + 0.2 - 0.006, `めがねが、目より内側にある（${rim[0]}）: ${who}`);
    // 左右のふちの間: 顔の中心から、ふちの内側のはしまで NOSE_CLEAR 以上（絵の図形から測る）
    const clear = rim[0] - 50 - inners[face.glasses] * rim[3];
    assert.ok(clear >= NOSE_GAP - 0.02, `めがねのふちの内側のはしが、顔の中心から ${clear}: ${who}`);
  }
  const browAt = at('browR');
  if (browAt) {
    same(browAt[0], 50 + L.browDx, '眉の横の位置');
    same(browAt[1], L.browY, '眉の高さ');
    same(browAt[2], L.browRot, '眉の傾き');
    same(browAt[3], 1, '眉の横の大きさ');
    same(browAt[4], 1, '眉の縦の大きさ');
  }
  // 左の物は、右の物を 顔の中心で左右に返した所（片方だけ ずれていない）
  for (const [right, left] of [['eyeR', 'eyeL'], ['browR', 'browL'], ['glassesR', 'glassesL'], ['lensR', 'lensL']]) {
    const [r, l] = [at(right), at(left)];
    assert.equal(Boolean(r), Boolean(l), `${right} と ${left} の片方だけがある: ${who}`);
    if (!r) continue;
    same(l[0], 100 - r[0], `${left} の横の位置`);
    same(l[1], r[1], `${left} の高さ`);
    same(l[2], -r[2], `${left} の傾き`);
    same(l[3], -r[3], `${left} の横の大きさ`);
    same(l[4], r[4], `${left} の縦の大きさ`);
  }
  // レンズの色の紙は、ふちと同じ所
  for (const [lens, frame] of [['lensR', 'glassesR'], ['lensL', 'glassesL']]) {
    const g = made.groups.find((x) => x.key === lens);
    if (g) assert.equal(g.t, made.groups.find((x) => x.key === frame)?.t, `${lens} の置き方が、ふちとちがう: ${who}`);
  }
  if (face.mole) {
    const g = made.groups.find((x) => x.key === 'mole');
    const [want] = moleOf(face.mole, L);
    assert.ok(g && g.t === HEAD_T && g.shapes.length === 1 && g.shapes[0].x === want.x && g.shapes[0].y === want.y, `ほくろの置き場所が、layout から求めた所とちがう: ${who}`);
  }
};

const list = combos();
const out = { seen: 0, bad: [], faces: {} };
for (let i = from; i < list.length; i += hands) {
  const { set, label, face } = list[i];
  const made = faceArt(face);
  drawnAsLaidOut(made, face, `[${set}] ${label}`);
  const found = check(made);
  for (const rule of new Set(found.map((v) => v.rule))) out.faces[`${rule}/${set}`] = (out.faces[`${rule}/${set}`] ?? 0) + 1;
  for (const v of found) if (enforced.includes(v.rule)) out.bad.push(`${v.rule} [${set}] ${label}: ${v.detail}`);
  out.seen++;
}
parentPort.postMessage(out);
