// 役割: 塗る細かさ・パーツの全番号・髪の紙の見分け・紙の差しかえ（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { BASE, countOf } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';

export const RES = 4;
export const SIZE = 100 * RES;
export const every = (part) => Array.from({ length: countOf(part) }, (_, i) => i);
// ⑫大きく ふくらむ髪（アフロ）: つるんとした 1枚の かたまり（卵形）にしない
/** translate / scale だけの変換を、点に当てる（右に書いた物から順に） */
export const applyT = (t, pt) => [...t.matchAll(/(translate|scale)\(([^)]+)\)/g)].reverse().reduce(([x, y], [, op, args]) => {
  const [a, b = a] = args.trim().split(/[ ,]+/).map(Number);
  return op === 'translate' ? [x + a, y + b] : [x * a, y * b];
}, pt);
/** 1枚ずつが別の紙の髪の層を、紙1枚ずつの層に分けた絵（どの紙が どれだけ見えているかを測る）。層の名前は「層#何枚目」 */
export const splitHair = (art) => ({
  ...art,
  groups: art.groups.flatMap((g) => (['hairBehind', 'hairTail', 'hairShoulder', 'hairOver'].includes(g.key) ? g.shapes.map((sh, i) => ({ ...g, key: `${g.key}#${i}`, shapes: [sh] })) : [g])),
});
export const isHair = (key) => String(key).startsWith('hair');
/** 結び目（ゴム）の紙: 塗りが無く、線だけの帯 */
export const isTie = (sh) => sh.k === 'p' && !sh.f && !!sh.s;
/** 紙を さしかえた絵（層の名前 → 図形の列）。反例を作る */
export const rehair = (art, layers) => {
  const groups = art.groups.filter((g) => !['hairBehind', 'hairBehindFlow', 'hairTail', 'hairShoulder', 'hairOver'].includes(g.key));
  const sample = art.groups.find((g) => g.key === 'hairBehind');
  const put = (key, before) => {
    if (!layers[key]) return;
    groups.splice(groups.findIndex((g) => g.key === before), 0, { ...sample, key, clip: key === 'hairTail' ? undefined : sample.clip, shapes: layers[key] });
  };
  put('hairBehind', 'neck');
  put('hairTail', 'neck');
  put('hairShoulder', 'ears');
  put('hairOver', 'head');
  return { ...art, groups };
};
export const paper = (d) => ({ k: 'p', d, f: '#674835', s: '#674835', w: 1.2 });
export const flipX = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${100 - Number(x)} ${y}`);
export const paperPair = (d) => [paper(d), paper(flipX(d))];
/** 反例の小道具: 頭に沿う髪の面（耳の うしろで終わる） */
export const CAP = paper('M50 16.5C67 16.5 79.5 28 79.2 43C79.4 48.8 78.3 54 75.1 55.8L24.9 55.8C21.7 54 20.6 48.8 20.8 43C20.5 28 33 16.5 50 16.5Z');
export const plainFace = (over = {}) => faceArt({ ...BASE, front: 0, hat: 0, back: 10, ...over });
// ---- うしろ髪の形（2回目の見直し。結んだ束・毛先・切り口・巻き毛） ----
/** うしろ髪の仕上がりを見る顔: 前髪は オールバック。アフロ・パーマは、巻いた前髪（くるくる）とだけ 組む（組み合わせの決まり pairs.ts） */
export const backFace = (over = {}) => faceArt({ ...BASE, front: [18, 19].includes(over.back) ? 18 : 15, hat: 0, back: 10, ...over });
/** 高さ -14〜116 の 見え方（舞台に写る所。枠の下のはしより 下も見る） */
export const STAGE_BOX = { x: -15, y: -14, span: 130 };
export const STAGE_SIZE = STAGE_BOX.span * RES;
// ---- 前髪の決まり（前髪A〜前髪G） ----
/** 前髪の図形に出る色（調べ用。0 = 髪の色 / 1 = 明るさの違う色 / まん中の色は その間） */
export const [TONE_C, TONE_L] = ['#000000', '#ffffff'];
export const lightOf = (color) => parseInt(color.slice(1, 3), 16) / 255;
/** 前髪の層だけを差しかえた絵（反例の小道具。形は テストの中で作った 変わらない物を使う） */
export const dressFront = (shapes, { fillToo = true } = {}) => {
  const art = faceArt({ ...BASE, front: 3, back: 0, shape: 0 });
  return {
    ...art,
    groups: art.groups
      .filter((g) => !g.key.startsWith('hair') || g.key === 'hairFront' || (fillToo && g.key === 'hairFill'))
      .map((g) => (g.key === 'hairFront' || g.key === 'hairFill' ? { ...g, shapes } : g)),
  };
};
export const gray = (d, w = 1.2) => ({ k: 'p', d, f: '#888888', s: '#888888', w });
