// 役割: 「しまわずに描いた絵」を作る（反例の道具）。おさめ方の決まり（pattern/worn.ts）が無かったら、どう見えるか
//   決まりは変えられないので、同じ顔に髪かざり（前髪をおさめないかぶり物）をのせた絵から前髪の紙を借りて、かぶり物の絵の前髪と差しかえる
// 入出力: untucked({ hat, front, back?, shape? }) → 絵（おさめない組では、いつもの絵と同じ） ／ sideClip(絵, 帽子) → その絵の髪で測った、帽子の横の丸い切り抜き
//   squeezed(絵, 倍率) → 前髪の層を、まん中（x = 50）へ寄せた・広げた絵 ／ tucksOf(帽子) → 決まりが何かする前髪の番号の列 ／ hidesOf(帽子) → そのうち、しまう番号の列
import assert from 'node:assert/strict';
import { matOf } from '../../../src/core/bounds.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt, tuckOf } from '../../../src/core/draw.ts';
import { coversEars, cradleOf, hasCrown, hasSides } from '../../../src/core/hairBack.ts';
import { isFlatFront } from '../../../src/core/hairFront.ts';
import { hat as hatOf } from '../../../src/core/hats.ts';
import { hatSide } from '../../../src/core/hatSide.ts';
import { LAYERS } from '../../../src/core/layers.ts';
import { wornFace } from '../../../src/core/pairs.ts';
import { HAT_SITS } from '../../../src/core/pattern/wornData.ts';
import { every } from './hairBase.mjs';

export const tucksOf = (hat) => every('front').filter((front) => tuckOf(hat, front));
export const hidesOf = (hat) => every('front').filter((front) => tuckOf(hat, front)?.hide);

/** おさめ方で変わる層 */
const BANGS = LAYERS.map((d) => d.key).filter((key) => /^hairF/.test(key) || key === 'hairShaved');
const CAPS = ['hat', 'hatBehind'];
const level = (g) => LAYERS.findIndex((d) => d.key === g.key);
/** 前髪をおさめない髪かざり・みじかい前髪・ツーブロック（髪かざりの下だけ低い形になる）・頭の上に面があり耳を出すうしろ髪 */
const PIN = HAT_SITS.indexOf('pin');
const [PLAIN, TWO_BLOCK] = [2, 25];
const CROWNED = every('back').find((back) => hasCrown(back) && !coversEars(back));

/** 髪の座標 → 枠の座標（どの絵でも同じ） */
const HAIR = matOf(faceArt({ ...BASE, hat: 0, front: PLAIN, back: 0 }).groups.find((g) => g.key === 'hairFront').t);
/** draw.ts と同じ測り方で、絵の髪から測り直す */
export const sideClip = (art, kind) => {
  const { hatY, hemX } = hatOf(kind, '#333333');
  const head = matOf(art.headT);
  return hatY === null || hemX === undefined ? undefined : hatSide(art.groups, head[3] * hatY + head[5], HAIR[0] * hemX + HAIR[4]);
};

export const untucked = ({ hat, front, back = 0, shape = BASE.shape }) => {
  const face = wornFace({ ...BASE, hat, front, back, shape });
  const art = faceArt(face);
  if (!tuckOf(face.hat, face.front)) return art;
  assert.equal(cradleOf(face.back, face.front), 0, '玉のあるつんつんは、髪かざりの下でも形が変わる（この道具では作れない）');
  const from = (more) => {
    const donor = wornFace({ ...face, hat: PIN, ...more });
    assert.ok(donor.front === face.front && donor.hat === PIN && !tuckOf(donor.hat, donor.front), `前髪 ${front} を借りられない`);
    return faceArt(donor).groups;
  };
  const deep = art.hatY !== null;
  const lent = from({});
  const bangs = deep && face.front === TWO_BLOCK && !hasCrown(face.back) ? [...lent.filter((g) => g.key === 'hairShaved'), ...from({ back: CROWNED }).filter((g) => g.key !== 'hairShaved')] : lent;
  // 頭に沿う髪としてしまうと、帽子も頭の大きさになる。しまわない絵の帽子は、ふつうの髪の上の大きさ
  const caps = deep && !isFlatFront(face.front) ? faceArt({ ...face, front: PLAIN }).groups : art.groups;
  // しまった髪の色で、帽子のあきをうめる紙も無い（頭の大きさの帽子だけ）
  const { bareHoleFill } = hatOf(face.hat, '#333333');
  const open = (g) => (bareHoleFill && g.shapes[0].d === bareHoleFill ? { ...g, shapes: g.shapes.slice(1) } : g);
  const groups = [
    ...art.groups.filter((g) => !BANGS.includes(g.key) && !CAPS.includes(g.key)),
    ...caps.filter((g) => CAPS.includes(g.key)).map(open),
    ...bangs.filter((g) => BANGS.includes(g.key)).map((g) => (LAYERS[level(g)].clip === 'underHat' ? { ...g, clip: deep ? 'hair' : undefined } : g)),
  ].sort((a, b) => level(a) - level(b));
  const plain = { ...art, groups };
  return { ...plain, hatClip: isFlatFront(face.front) && !hasSides(face.back) ? undefined : sideClip(plain, face.hat) };
};

export const squeezed = (art, by) => ({ ...art, groups: art.groups.map((g) => (BANGS.includes(g.key) ? { ...g, t: `translate(50 0) scale(${by} 1) translate(-50 0) ${g.t}` } : g)) });
