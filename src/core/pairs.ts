/**
 * 役割: パーツの組み合わせの決まり。どの組み合わせを選んでも、現実にあり得ない絵にしない（「選ぶと絵が破綻する」を無くす）し、選んだのに絵が変わらない、も無くす。
 * 入出力:
 *   wornFace(face) → 実際に描く顔（選んだ番号 → 描く番号。変える所が無ければ同じ物を返す）。絵を組み立てる入口（faceArt）で1回だけ通す
 *     ① 前髪「なし」× うしろ髪（なし・サイドだけのほか全部）→ 上の髪を描く。巻いたうしろ髪（アフロ・パーマ）にはくるくる、ほかはオールバック
 *        （額からてっぺんまで肌のままだと、はげた頭に髪をかぶったように見える。えりあしだけでも、坊主頭の耳の下から髪が出て見える）
 *     ② 横を刈った前髪（坊主・ソフトモヒカン）× うしろ髪 → うしろ髪は描かない（刈った頭に長い髪・うなじの髪を付けたように見える）
 *     ③ 髪に留めるかざり（wornData.ts の HAT_SITS が pin）× 留める髪が無い頭（前髪がなし・坊主で、うしろ髪も頭の上に無い）→ かざりは描かない（肌に貼ったように見える）
 *     ④ 巻いたうしろ髪（アフロ・パーマ）× 巻いていない前髪 → うしろ髪は描かない（もこもこの手前に、まっすぐな髪のかぶとをのせたように見える）
 *     選んだ番号そのものは変えない（保存する顔・選ぶ画面の印はそのまま）
 *   pickFace(face, part, value) → そのパーツを value に選んだあとの顔。選ぶ画面のタイルの絵と、タイルを押したときの顔の両方がこれを使う（タイルの絵＝押したあとの顔）
 *     横を刈った前髪のまま、うしろ髪を選んだら、前髪をオールバックに替える（② のままだと、どのうしろ髪を選んでも絵が変わらない）
 *     巻いていない前髪のまま、アフロ・パーマを選んだら、前髪をくるくるに替える（④ のままだと、選んでも絵に出ない）。前髪「なし」はそのまま（① でくるくるに描かれる）
 *     逆（うしろ髪のあるまま坊主・ソフトモヒカンを選ぶ・アフロのまままっすぐな前髪を選ぶ）は、番号を変えない。うしろ髪は ②④ で描かれず、合う前髪に戻すとまた出る
 *   shownOf(face, part, count) → 選ぶ画面に並べる番号（小さい順）。押したあとの絵が、もっと小さい番号のタイルと同じになる番号は並べない（同じ絵のタイルを2つ並べない）
 *     前髪: うしろ髪のある顔では「なし」が ① でオールバック（巻いたうしろ髪ならくるくる）の絵になるので、オールバック（くるくる）のタイルは並べない（「なし」がその絵のタイル）
 *     かぶり物: 留める髪の無い頭では、髪に留めるかざり（③）は「なし」と同じ絵になるので並べない。前髪・うしろ髪・かぶり物のほかのパーツは全部並べる
 *   markOf(face, part) → 選ぶ画面で印を付ける番号: 並べたタイルのうち、押しても絵が変わらない（＝ いまの絵の）タイルの番号
 *     選んだ物が組み合わせの決まり（②③④・サイドだけ）で絵に出ていない間は 0（「なし」）。オールバックを選んだ顔にうしろ髪があれば、印は「なし」（同じ絵の、並んでいるほうのタイル）
 *     印の付いたタイルの物は、いつも絵に出ている（印がアフロに付いているのに絵はアフロでない、を無くす）。印はいつも並べたタイルのどれかに付く
 *     どのパーツが当てはまるかは、パーツ自身の札（pattern/sideData.ts の cropped・curly と面の有無・pattern/wornData.ts の HAT_SITS）で決まる。番号の一覧は持たない
 *   hidesShavedSide(face) → 頭に貼った刈った面（ツーブロック）を出さない顔か（頭の横に面のあるうしろ髪と重ねるとき。横の髪の下から刈った色をのぞかせない）。描く顔（wornFace のあと）を渡す
 * テスト: tests/pairs.test.mjs
 */
import { countOf, whole, type Face, type FacePart } from './code.ts';
import { hasCrown, hasSides } from './hairBack.ts';
import { hasShaved, hasTop } from './hairFront.ts';
import { backSide, endOf } from './pattern/side.ts';
import { BACK_SIDES, type BackSide } from './pattern/sideData.ts';
import { HAT_SITS } from './pattern/wornData.ts';

/** 前髪「なし」の代わりに描く上の髪（オールバック） */
export const SLICK_FRONT = 15;
/** 巻いたうしろ髪に合わせて描く・替える上の髪（くるくる） */
export const CURLY_FRONT = 18;
/** 横を刈った前髪（坊主・ソフトモヒカン）。うしろ髪とは重ねない */
const isCropped = (front: number) => endOf(front).cropped === true;
/** 頭の上に髪の無い人の、横だけの髪（サイドだけ。頭の丸みに沿ううすい面）。上に髪があると、その下にかくれる */
const isSideOnly = (back: number) => hasSides(back) && !hasCrown(back);
/** 髪に留めるかざり（リボン・ヘアピン・花かざり）。留める髪が無い頭には描かない */
const isPinned = (hat: number) => HAT_SITS[hat] === 'pin';
/** 頭ぜんたいが巻き毛のうしろ髪（アフロ・パーマ）は、巻いた前髪（くるくる・ツイストパーマ）とだけ重ねる */
const isCurlyBack = (back: number) => backSide(back).curly === true;
const isCurlyFront = (front: number) => endOf(front).curly === true;
/** その性質の番号の列（札から作る。小さい順） */
export const PINNED_HATS: readonly number[] = HAT_SITS.flatMap((sit, hat) => (sit === 'pin' ? [hat] : []));
export const CURLY_BACKS: readonly number[] = (BACK_SIDES as readonly BackSide[]).flatMap(({ curly }, back) => (curly ? [back] : []));

/** The face as it is really drawn, after settling combinations that cannot be worn together. */
export function wornFace(face: Face): Face {
  let { front, back, hat } = face;
  if (front === 0 && isCurlyBack(back)) front = CURLY_FRONT;
  else if (front === 0 && back !== 0 && !isSideOnly(back)) front = SLICK_FRONT;
  if (isSideOnly(back) && front !== 0) back = 0;
  if (isCropped(front)) back = 0;
  if (isCurlyBack(back) && !isCurlyFront(front)) back = 0;
  if (isPinned(hat) && !hasTop(front) && !hasCrown(back)) hat = 0;
  return front === face.front && back === face.back && hat === face.hat ? face : { ...face, front, back, hat };
}

/** The face after picking `value` for `part`. Also changes the hair when the new part would be hidden otherwise. */
export function pickFace(face: Face, part: FacePart, picked: number): Face {
  const value = whole(part, picked, countOf(part), face[part]);
  const next = { ...face, [part]: value };
  if (part !== 'back' || value === 0) return next;
  if (isSideOnly(value)) next.front = 0;
  else if (isCurlyBack(value)) next.front = next.front === 0 || isCurlyFront(next.front) ? next.front : CURLY_FRONT;
  else if (isCropped(next.front)) next.front = SLICK_FRONT;
  return next;
}

export const hidesShavedSide = (face: Face): boolean => hasShaved(face.front) && hasSides(face.back);

/** 組み合わせの決まりが絵を変えるパーツ（ほかのパーツは、選んだ番号がそのまま絵に出る） */
const PAIRED: readonly FacePart[] = ['front', 'back', 'hat'];
/** 描く顔の髪とかぶり物の組（同じ文字なら、ほかのパーツが同じ顔どうしは同じ絵） */
const lookOf = (face: Face): string => {
  const w = wornFace(face);
  return `${w.front}-${w.back}-${w.hat}`;
};

/** The kinds to show as tiles, without the ones that would look the same as another. */
export function shownOf(face: Face, part: FacePart, count: number): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  if (!PAIRED.includes(part)) return all;
  const seen = new Set<string>();
  return all.filter((i) => {
    const look = lookOf(pickFace(face, part, i));
    if (seen.has(look)) return false;
    seen.add(look);
    return true;
  });
}

/** The tile to highlight for a face. */
export function markOf(face: Face, part: FacePart): number {
  if (!PAIRED.includes(part)) return face[part];
  const now = lookOf(face);
  for (let i = 0; i < countOf(part); i++) if (lookOf(pickFace(face, part, i)) === now) return i;
  return wornFace(face)[part] === 0 ? 0 : face[part];
}
