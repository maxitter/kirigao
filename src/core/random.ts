/**
 * 役割: おまかせの顔（純粋な関数）。好みの分かれる物（ひげ・サングラス・帽子・しわ・はでな髪の色）は控えめに出す。
 *   目・眉・鼻・口の位置や大きさも、3人に1か所ほどずつ1目盛りだけ動かす（全員が標準の位置だと、パーツがちがっても同じ人に見える）
 *   出す顔は、組み合わせの決まり（pairs.ts の wornFace）を通した顔＝選んだ番号のまま絵になる（坊主にリボンのような、番号はあるのに描かれない組を出さない）
 * 入出力: randomFace(rand?) → Face / randomFaceId(rand?) → 符号
 *   randomFaces(count, { avoid?, rand? }) → Face[] … 並べても、同じ人・似た人がいるように見えない顔。背景だけがちがう同じ絵も出さない。avoid: もう並んでいる顔（符号か Face）
 *   rand: 0 以上 1 未満の乱数（既定 Math.random。テストで固定できる）
 */
import { ADJUST_PARTS, BASE, countOf, faceId, faceOf, fillFace, NEUTRAL, type Face, type FacePart } from './code.ts';
import { faceArt, type FaceArt } from './draw.ts';
import { hasShaved, hasTop } from './hairFront.ts';
import { CURLY_BACKS, wornFace } from './pairs.ts';
import { HAIRS } from './palette.ts';
import { endOf } from './pattern/side.ts';

type Rand = () => number;

/** うしろ髪の出し方（くり返した番号ほど、よく出る）: 短い髪の前髪・長い髪むけの前髪・ほかの前髪。どの前髪がどれかは、前髪の札（pattern/sideData.ts の suits）で決まる */
const SHORTS = [0, 0, 0, 1, 1, 29] as const;
const LONGS = [3, 6, 6, 7, 7, 9, 10, 11, 25, 27, 27, 30, 30, 34] as const;
const ANY = [1, 2, 3, 3, 4, 5, 6, 6, 7, 7, 8, 9, 10, 10, 11, 12, 13, 14, 15, 16, 17, 20, 21, 22, 23, 25, 26, 27, 27, 28, 28, 29, 30, 30, 31, 32, 33, 34, 35] as const;
/** 巻いた前髪のうしろ髪: なしか、頭ぜんたいの巻き毛。大きい番号から並べる（同じ乱数で出る顔を変えない） */
const CURLS = [0, ...[...CURLY_BACKS].reverse()];
/** 白髪・グレーか: 色みがうすく（赤・緑・青の差が小さく）、黒より明るい */
const isGray = (hairColor: number): boolean => {
  const rgb = [1, 3, 5].map((i) => parseInt(HAIRS[hairColor].slice(i, i + 2), 16));
  return Math.max(...rgb) - Math.min(...rgb) < 20 && Math.min(...rgb) > 100;
};

/** A random face. Pass your own `rand` (0 ≤ n < 1) to get the same face every time. */
export function randomFace(rand: Rand = Math.random): Face {
  const pick = (n: number) => Math.floor(rand() * n);
  const from = (list: readonly number[]) => list[pick(list.length)];
  /** 確率 p で 1〜n-1 のどれか、そうでなければ 0 */
  const maybe = (p: number, n: number) => (rand() < p ? 1 + pick(n - 1) : 0);
  const face = { ...BASE };
  // 髪の無い・刈った前髪に、長いうしろ髪は付けない（ちぐはぐな顔を出さない）
  face.front = from([2, 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 17, 18, 16, 1, 25, 30, 31, 31, 32, 33, 34, 35]);
  const bald = !hasTop(face.front) || hasShaved(face.front);
  // 短い髪の前髪（みじかい・つんつん・ベリーショート・コンマ・ツイスト）には短いうしろ髪、長い髪むけの前髪（顔まわり・かきあげ）には長いうしろ髪
  const { suits, curly } = endOf(face.front);
  if (suits) face.back = from(suits === 'short' ? SHORTS : LONGS);
  else face.back = bald || rand() < 0.42 ? 0 : from(curly ? CURLS : ANY);
  face.hairColor = rand() < 0.68 ? from([0, 0, 1, 1, 2, 2, 3, 4]) : pick(countOf('hairColor'));
  face.hat = maybe(0.14, countOf('hat'));
  face.hatColor = pick(countOf('hatColor'));
  face.shape = pick(countOf('shape'));
  face.skin = rand() < 0.35 ? pick(5) : pick(countOf('skin'));
  face.ear = from([0, 0, 0, 0, 1, 2]);
  face.brow = from([1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12]);
  face.eye = rand() < 0.72 ? from([0, 0, 2, 3, 4, 5, 7, 9, 13, 14, 20, 22]) : pick(countOf('eye'));
  face.nose = rand() < 0.9 ? from([1, 1, 1, 2, 3, 4, 5, 6, 7, 8]) : 0;
  face.mouth = rand() < 0.65 ? from([0, 0, 1, 2, 3, 10]) : from([4, 5, 6, 7, 9, 11, 13, 16, 17, 19]);
  face.cheek = rand() < 0.16 ? 1 : maybe(0.1, countOf('cheek'));
  face.mole = maybe(0.12, countOf('mole'));
  // しわは、白髪・グレーの人に多く
  face.line = maybe(isGray(face.hairColor) ? 0.4 : 0.03, countOf('line'));
  face.glasses = rand() < 0.24 ? (rand() < 0.4 ? from([1, 2, 3, 4]) : 1 + pick(countOf('glasses') - 1)) : 0;
  face.glassesColor = rand() < 0.6 ? 0 : pick(countOf('glassesColor'));
  // ひげは、うしろ髪が短いときだけ（おさげにひげ、のようなちぐはぐを出さない）
  face.beard = (SHORTS as readonly number[]).includes(face.back) ? maybe(0.1, countOf('beard')) : 0;
  face.earring = maybe(0.1, countOf('earring'));
  face.wear = pick(countOf('wear'));
  face.wearColor = pick(countOf('wearColor'));
  face.bg = pick(countOf('bg'));
  for (const part of ADJUST_PARTS) if (rand() < 0.3) face[part] = NEUTRAL + (rand() < 0.5 ? -1 : 1);
  return wornFace(face);
}

export const randomFaceId = (rand: Rand = Math.random) => faceId(randomFace(rand));

/** 並べたときに「同じ人だ」と見える手がかりと、その強さ。[パーツ, 強さ, 0（なし）どうしも同じと数えるか] */
const CLUES: readonly (readonly [FacePart, number, boolean])[] = [['front', 3, true], ['back', 2, false], ['hairColor', 2, true], ['hat', 4, false], ['glasses', 2, false], ['beard', 3, false], ['wear', 2, true], ['wearColor', 1, true], ['bg', 2, true], ['skin', 1, true]];
/** 前髪とうしろ髪の両方が同じ（＝同じ髪型） */
const SAME_HAIR = 6;
/** 1人を決めるのに見くらべる候補の数と、くらべる相手の数（近くに並ぶ、新しいほうから） */
const [TRIES, NEIGHBORS] = [16, 120];

const likeness = (a: Face, b: Face): number =>
  CLUES.reduce((n, [part, w, zero]) => n + (a[part] === b[part] && (zero || a[part] !== 0) ? w : 0), a.front === b.front && a.back === b.back ? SAME_HAIR : 0);

const pictures = new WeakMap<FaceArt, string>();
/**
 * 絵の見出し（背景は数えない）。同じなら、背景を除いて同じ絵。
 * 番号でなく、描いた絵で見分ける（帽子に隠れた前髪・髪に隠れた耳・鼻が無いときの鼻の位置のように、番号がちがっても同じ絵になる組が多い）
 */
const pictureOf = (face: Face): string => {
  const art = faceArt(face);
  let id = pictures.get(art);
  if (id === undefined) {
    const text = JSON.stringify({ ...art, bg: '' });
    let [a, b] = [0xdeadbeef, 0x41c6ce57];
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    pictures.set(art, (id = `${a >>> 0}-${b >>> 0}-${text.length}`));
  }
  return id;
};

/** 種から決まる乱数。渡された乱数が止まっていて、使った顔しか出てこないときの代わり */
const seeded = (seed: number): Rand => {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

export interface RandomFacesOptions {
  /** Faces that are already on screen. The new ones will not look like these either. */
  avoid?: readonly (Partial<Face> | string)[];
  /** Random numbers, 0 ≤ n < 1. Default `Math.random`. */
  rand?: Rand;
}

/** Random faces that do not look alike, for showing side by side. */
export function randomFaces(count: number, { avoid = [], rand = Math.random }: RandomFacesOptions = {}): Face[] {
  if (!Number.isSafeInteger(count) || count < 0) throw new TypeError(`kirigao: count must be a non-negative integer, got ${count}`);
  if (!Array.isArray(avoid)) throw new TypeError('kirigao: avoid must be an array of faces');
  const others = Array.from(avoid as readonly (Partial<Face> | string)[], (v) => {
    const face = typeof v === 'string' ? faceOf(v) : fillFace(v);
    if (!face) throw new TypeError(`kirigao: invalid face code ${JSON.stringify(v)}`);
    return wornFace(face);
  });
  const used = new Set(others.map(pictureOf));
  const made: Face[] = [];
  while (made.length < count) {
    const near = others.slice(-NEIGHBORS);
    // いちばん似ている相手との近さで並べ、同じなら全員との近さで並べる
    const tries = Array.from({ length: TRIES }, () => {
      const face = randomFace(rand);
      const marks = near.map((o) => likeness(face, o));
      return { face, most: Math.max(0, ...marks), sum: marks.reduce((a, b) => a + b, 0) };
    }).sort((a, b) => a.most - b.most || a.sum - b.sum);
    let best = tries.find((v) => !used.has(pictureOf(v.face)))?.face;
    // 渡された乱数で決まらなければ、まだ無い絵が出るまで、代わりの乱数で続ける
    for (let i = 0; !best; i++) {
      const face = randomFace(seeded(others.length * 7919 + i));
      if (!used.has(pictureOf(face))) best = face;
    }
    used.add(pictureOf(best));
    others.push(best);
    made.push(best);
  }
  return made;
}
