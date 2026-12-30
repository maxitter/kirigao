/**
 * 役割: 「タイルを見て選べる」ことの点検。エディタのタイル（spec.ts のページ）を画素に塗り分けて（auditPaint.ts）、
 *   ほかのパーツを付けていても・微調整を動かしていても、ふだん見分けられる2つのタイルが同じ絵にならないことを確かめる（純粋な関数）。
 * 入出力:
 *   tilePages() → TilesPage[] … タイルで選ぶページの全部（はいけいもふくむ）
 *   tileAudit(pages = tilePages()) → { faults, pairs, bases, used, same, looks, strays }
 *     faults … 見分けられなくなるタイルの組（TileFault[]）。無ければ空
 *       比べるのは、その顔で並べるタイル（pairs.ts の shownOf）どうしだけ。並べないタイル（押したあとの絵がほかのタイルと同じ）は数えない
 *     pairs[ページのパーツ] … 既定の顔（BASE）で並べて、見分けられた組の数 / bases[ページのパーツ] … 既定の顔と比べた「替えた顔」の数。点検を飛ばすと、この数が減る
 *     strays … 絵にした全部の顔で見つけた、関係ない物の写りこみ（タイル④）
 *   tileFaults(pages?) → TileFault[] … tileAudit の faults だけ
 *   tileSwaps(page) → Swap[][] … そのページで比べる「替えた顔」の全部。1つの顔は [パーツ, 値] の列。外して見せるパーツ（hide）は替えない
 *     (1) ほかのパーツを1つだけ替えた顔（タイルで選ぶ全パーツの全種類）と、色を1つだけ替えた顔（服の色は全ページ〔服を外しても Tシャツの色は残る〕・帽子とめがねの色はそのパーツのページ。全部の色） (2) 微調整を1つだけ端（0 かいちばん大きい値）にした顔
 *     (3) 目・眉・鼻・口のページは、重なりうるパーツ（OVERLAPS の全種類）と、そのページの微調整の端（TUNES）を、1つずつ組にした顔
 *   tileDiff(page, v, w, face = BASE) → number … その顔で、タイル v と w のちがう画素の数
 *   TileFault … page（ページのパーツ）/ swaps（替えたパーツと値の列）/ pair（タイルの番号2つ）/ diff（ちがう画素の数）
 *   tileHides(pages?) → Hidden[] … タイル①「かくれない」: 選ぶ物の画素のうち、ほかのパーツを1つ替えた顔（tileSwaps の、タイルで選ぶパーツの分）で見えなくなる割合の全部 / hideFaults(hides, allowed = COVERS) → HIDE_MAX をこえ、理由つきの例外（COVERS）に入らない物
 *   tileCuts(pages?) → Cut[] … タイル②「切れない」: 選ぶ物の画素のうち、タイルの外に出る割合（辺ごと） / cutFaults(cuts, allowed = TRIMS) → CUT_MAX をこえ、理由つきの例外（TRIMS）に入らない物
 *     選ぶ物の画素 … そのパーツの層（OWN）が見えている画素。「なし」など描かない物は測らない。①は見えている画素の「数」で比べるので、置き場所が動いただけ（口がほくろの分上がるなど）は数えない。耳かざりは、付いている耳（SEAT）がかくれた割合も見て、大きい方を取る
 *   tileFrame(page, v, face?) → { left, right, top, bottom } | null … タイル③「主役」: 選ぶ物を囲む四角（タイルの一辺 = 1）
 *     tileWide(page) → そのページの中央の種類のはば ÷ タイルのはば。WIDE_MIN が下限 / thinSides(page, v, face?) → ふちまでの余白が GAP_MIN に足りない辺（OPEN_SIDES の辺は求めない）
 *   tileStrays(page, v, face = BASE) → Stray[] … タイル④「関係ない物を写さない」: SCENES（ページごとの、写ってよい地と手がかり）に無い層が写っている・手がかりがふちで切れている
 *   tileLayers(page, v, face = BASE) → タイルの絵に写っている層の名前 / tileEdges(page, v, layers, face = BASE) → その層の紙がタイルのふちに接しているか（どちらもテスト用）
 * 写す範囲は tileView（そのタイルだけ別の範囲の物もふくむ）で取る。
 * 測り方: 画素は、タイルの一辺を TILE_PX に分けた格子。画素ごとに「いちばん上に見えている紙の層と色」と「その上にのる半透明の印の層と色」を比べる。紙の無い所は、背景の色で比べる。
 *   既定の顔で TILE_DIFF 画素以上ちがう2つのタイルが、替えた顔で TILE_DIFF 画素未満しかちがわなければ、違反。
 *   同じ層の中の色ちがい（黒目の位置・そばかす・ネクタイの形）も、形が同じで色だけが違う種類も見分ける。
 *   見ないもの: 影・色の近さ（少しでも違う色は、違う絵と数える）・同じ層で同じ色の紙どうしの重なり。層がちがえば、同じ色の紙でも違う絵と数える（実物では、紙の影だけで見分ける）。上の (1)〜(3) のほかの、2つ以上替えた顔
 */
import { isInk, paint, type Box } from './auditPaint.ts';
import { ADJUST_PARTS, BASE, countOf, faceId, type Face, type FacePart } from '../core/code.ts';
import { faceArt, type Group } from '../core/draw.ts';
import type { Shape } from '../core/geom.ts';
import type { LayerKey } from '../core/layers.ts';
import { PINNED_HATS, shownOf } from '../core/pairs.ts';
import { CATEGORIES, tileFace, tileView, type TilesPage } from '../core/spec.ts';

/** タイルの一辺を分ける数（画面のタイルは一辺約70pt） */
export const TILE_PX = 64;
/** これだけの画素がちがえば、2つのタイルは見分けられる */
export const TILE_DIFF = 3;

/** 替えたパーツと、その値 */
export type Swap = readonly [FacePart, number];
export interface TileFault {
  page: FacePart;
  swaps: readonly Swap[];
  pair: readonly [number, number];
  diff: number;
}
export interface TileAudit {
  faults: TileFault[];
  pairs: Partial<Record<FacePart, number>>;
  bases: Partial<Record<FacePart, number>>;
  /** ページごとに、絵にした顔の ID（絵にした順。既定の顔のタイル → 替えた顔のタイル） */
  used: Partial<Record<FacePart, string[]>>;
  /** ページごとに、替えてもどのタイルの絵も既定の顔と同じだった組（替えた物が、タイルに写っていない）。'パーツ値' を ' + ' でつないだ文字列 */
  same: Partial<Record<FacePart, string[]>>;
  /** ページごとに、絵にしたタイルの合い印（絵にした順。used と同じ並び）。テストが、別に作った顔の絵と突き合わせる */
  looks: Partial<Record<FacePart, number[]>>;
  /** 絵にした全部の顔で見つけた、関係ない物の写りこみ（同じタイル・同じ層は1つにまとめる） */
  strays: Stray[];
}
/** タイル①: 選ぶ物が、ほかのパーツにかくれてよい割合（既定の顔で見えている画素のうち） */
export const HIDE_MAX = 0.1;
/** page のタイル tile で、part を kind に替えると、選ぶ物の画素が lost の割合だけ見えなくなる */
export interface Hidden {
  page: FacePart;
  part: FacePart;
  kind: number;
  tile: number;
  lost: number;
}
/** かくれてよい組（理由つき）。kinds・tiles を省くと全部。max をこえてかくれたら、例外にならない */
export interface Cover {
  page: FacePart;
  part: FacePart;
  kinds?: readonly number[];
  tiles?: readonly number[];
  max: number;
  why: string;
}
export const COVERS: readonly Cover[] = [
  { page: 'back', part: 'front', max: 0.3, why: '前髪は うしろ髪の手前。上へ ふくらむ前髪（くるくる・つんつん・ツイストパーマ など）は、おだんごの 根もとや 横の髪に 重なる。つなぎの紙の形も 変わる' },
  { page: 'back', part: 'shape', kinds: [3, 4, 5, 6, 7, 8, 9], max: 0.62, why: '顔は うしろ髪の手前。ほおの広い・あごの長い輪郭では、えりあし・短い髪の すそが 顔のうしろへ 入る（はしは 残って見える）' },
  { page: 'back', part: 'ear', kinds: [2], tiles: [24], max: 0.17, why: '大きい耳は、耳の うしろの 横の髪（サイドだけ）の 手前に 出る。横の髪は 小さい（タイルで 20 画素ほど）ので、範囲を 少し 変えるだけで 9〜16% の間で ぶれる。髪の 外のふちは 残る' },
  { page: 'ear', part: 'shape', kinds: [3, 4, 5, 6, 7, 8, 9], max: 0.54, why: '耳は 顔のうしろ。ほおの広い輪郭では、耳の内側が 顔のうしろへ 入る（耳の 外のふちは 残り、3種の大きさは 見分けられる）' },
  { page: 'hat', part: 'front', kinds: [30], tiles: [15], max: 0.13, why: '王冠の 奥のふちは、上へ出る髪の うしろ（髪が 輪の中を 通る。pattern/ringHair.ts）。手前の 山と 玉は 全部 見える' },
  { page: 'bg', part: 'front', max: 0.26, why: '人は 背景の手前。背景は 1色なので、残りの所で 色が分かる' },
  { page: 'bg', part: 'back', max: 0.56, why: '人は 背景の手前（同上）' },
  { page: 'bg', part: 'hat', kinds: [5, 16], max: 0.13, why: '人は 背景の手前（同上。つばの広い帽子）' },
];

/** タイル②: 選ぶ物が、タイルの1つの辺の外へ出てよい割合（選ぶ物の全部の画素のうち） */
export const CUT_MAX = 0.015;
export const SIDES = ['top', 'bottom', 'left', 'right'] as const;
export type Side = (typeof SIDES)[number];
export interface Cut {
  page: FacePart;
  tile: number;
  side: Side;
  cut: number;
}
/** 切れてよい辺（理由つき）。tiles を省くと全部。max をこえて切れたら、例外にならない */
export interface Trim {
  page: FacePart;
  sides: readonly Side[];
  tiles?: readonly number[];
  max: number;
  why: string;
}
export const TRIMS: readonly Trim[] = [
  { page: 'back', sides: ['bottom'], tiles: [7, 8, 30], max: 0.43, why: '胸より下まである 長い髪の すそ。肩より下へ 続くことと、髪の はば・波は 写っている' },
  { page: 'ear', sides: ['left'], max: 0.52, why: '右の耳に 寄って写す（左の耳は 写さない）' },
  { page: 'earring', sides: ['left'], max: 0.55, why: '右の耳に 寄って写す（左の耳は 写さない）。小さい物なので、画素の丸めで 半分より 少し多く 出る' },
  { page: 'wear', sides: ['left', 'right'], max: 0.2, why: '肩の はしと 腕。えり・前立て・柄を 大きく見せるために、胸の まん中に 寄る' },
  { page: 'bg', sides: ['top', 'bottom', 'left', 'right'], max: 1, why: '背景は 枠の外まで 続く' },
];

/** 目・眉・鼻・口に重なりうるパーツ */
const OVERLAPS: readonly FacePart[] = ['front', 'hat', 'glasses', 'beard'];
/** 色の列で選ぶ色: [色を付けるパーツ, 色]。服の色は全部のページで（服を外しても Tシャツの色は残る）、帽子・めがねの色はそのパーツのページで替える（ほかのページでは、既定の顔が付けていないので、絵が変わらない） */
const SWATCHES: readonly (readonly [FacePart, FacePart])[] = [['wear', 'wearColor'], ['hat', 'hatColor'], ['glasses', 'glassesColor']];
/** ページのパーツを動かす微調整 */
const TUNES: Partial<Record<FacePart, readonly FacePart[]>> = {
  eye: ['eyeY', 'eyeGap', 'eyeSize', 'eyeTilt'],
  brow: ['browY', 'browTilt', 'eyeY'],
  nose: ['noseY', 'noseSize'],
  mouth: ['mouthY', 'mouthSize'],
};

export const tilePages = (): TilesPage[] => CATEGORIES.flatMap((c) => c.pages).filter((p): p is TilesPage => p.kind === 'tiles');

/** そのパーツを、既定の顔とちがう値に替える全部 */
const kindsOf = (part: FacePart): Swap[] => Array.from({ length: countOf(part) }, (_, v): Swap => [part, v]).filter(([, v]) => v !== BASE[part]);
/** 微調整の両端 */
const endsOf = (part: FacePart): Swap[] => [[part, 0], [part, countOf(part) - 1]];

export function tileSwaps(page: TilesPage): Swap[][] {
  const shown = (part: FacePart) => part !== page.part && !page.hide?.includes(part);
  const kinds = tilePages().map((p) => p.part).filter(shown).flatMap(kindsOf);
  const over = OVERLAPS.filter(shown).flatMap(kindsOf);
  const colors = SWATCHES.filter(([owner]) => owner === page.part || owner === 'wear').flatMap(([, color]) => kindsOf(color));
  const tunes = (TUNES[page.part] ?? []).filter(shown).flatMap(endsOf);
  return [...[...kinds, ...colors, ...ADJUST_PARTS.filter(shown).flatMap(endsOf)].map((s) => [s]), ...over.flatMap((o) => tunes.map((t) => [o, t]))];
}

// ---- タイルの絵 ----
/** 絵の番号。「層と色」か「下の絵の番号＋上にのる印の番号」ごとに1つ（どの顔でも同じ番号になるので、そのまま比べられる） */
const ids = new Map<string | number, number>();
/** 絵の番号 → 見えている紙と、その上の印の層（背景の色だけなら、空） */
const layersOf: (readonly LayerKey[])[] = [[]];
function idOf(key: string | number, layers: () => readonly LayerKey[]): number {
  let id = ids.get(key);
  if (id === undefined) {
    ids.set(key, (id = ids.size + 1));
    layersOf[id] = layers();
  }
  return id;
}
/** 上にのる印の番号を、下の絵の番号と1つの数にまとめるときの桁（番号は、これよりずっと少ない） */
const STACK = 2 ** 20;

const isMark = (s: Shape) => s.o !== undefined && s.o < 1;
const inked = (color: string | undefined) => (isInk(color) ? color : undefined);

/** 層1つを、同じ色が続くかたまりごとの紙に分ける（置き場所と切り抜きは同じ）。塗りと線の色がちがう図形は、塗りと線に分ける */
function sheetsOf(g: Group): { id: number; mark: boolean; group: Group }[] {
  const out: { id: number; mark: boolean; group: Group }[] = [];
  const put = (shape: Shape, color: string) => {
    const mark = isMark(shape);
    const id = idOf(`${g.key} ${color} ${mark ? shape.o : 1}`, () => [g.key]);
    const last = out[out.length - 1];
    if (last?.id === id) last.group.shapes.push(shape);
    else out.push({ id, mark, group: { ...g, shapes: [shape] } });
  };
  for (const s of g.shapes) {
    const [f, l] = [inked(s.f), inked(s.s)];
    if (f && l && f !== l) {
      put({ ...s, s: undefined }, f);
      put({ ...s, f: undefined }, l);
    } else if (f ?? l) put(s, (f ?? l)!);
  }
  return out;
}

const boxOf = (view: string): Box => {
  const [x, y, span] = view.split(' ').map(Number);
  return { x, y, span };
};

/** タイルの絵を、画素ごとの「見えている紙の番号（その上に半透明の印があれば、印も合わせた番号）」にする */
const look = (face: Face, view: string): Int32Array => lookIn(face, boxOf(view), TILE_PX / boxOf(view).span);
function lookIn(face: Face, box: Box, res: number): Int32Array {
  const art = faceArt(face);
  const sheets = art.groups.flatMap(sheetsOf);
  const p = paint({ ...art, groups: sheets.map((s) => s.group) }, res, box);
  const out = new Int32Array(p.size * p.size);
  const ground = idOf(`背景 ${art.bg}`, () => []);
  for (let i = 0; i < out.length; i++) out[i] = p.top[i] < 0 ? ground : sheets[p.top[i]].id;
  sheets.forEach(({ id, mark }, k) => {
    if (!mark) return;
    const on = p.marks[k];
    for (let i = 0; i < out.length; i++) if (on[i] && k > p.top[i]) {
      const under = out[i];
      out[i] = idOf(under * STACK + id, () => [...layersOf[under], ...layersOf[id]]);
    }
  });
  return out;
}
/** タイル v の絵 */
const tileLook = (page: TilesPage, v: number, face: Face): Int32Array => look(tileFace(face, page, v), tileView(page, v));
/** タイルの絵の合い印 */
export function lookMark(pic: Int32Array): number {
  let h = 2166136261;
  for (let i = 0; i < pic.length; i++) h = Math.imul(h ^ pic[i], 16777619) >>> 0;
  return h;
}
/** 顔 face を、写す範囲 view のタイルにした絵の合い印（テスト用） */
export const tileLookMark = (face: Face, view: string): number => lookMark(look(face, view));
/** ちがう画素の数（stop まで数えたらやめる） */
function differ(a: Int32Array, b: Int32Array, stop = Infinity): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++n >= stop) return n;
  return n;
}
export const tileDiff = (page: TilesPage, v: number, w: number, face: Face = BASE): number =>
  differ(tileLook(page, v, face), tileLook(page, w, face));

// ---- 選ぶ物が主役に写っているか（タイル①・②） ----
/**
 * ページのパーツを描く層。ここに無いページは、別の数え方をする:
 *   はいけい … 紙の無い所 / うしろ髪・ほっぺ・しわ … その顔からこのパーツだけを「なし」にした絵とちがう所
 *   （うしろ髪はつなぎの紙を前髪の層に描く。ほっぺとしわは同じ層に描く。層だけでは、選ぶ物の紙を数えそこなう）
 */
const OWN: Partial<Record<FacePart, readonly LayerKey[]>> = {
  front: ['hairShaved', 'hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree'],
  shape: ['head'],
  ear: ['ears'],
  eye: ['eyeR', 'eyeL'],
  brow: ['browR', 'browL'],
  nose: ['nose'],
  mouth: ['mouth'],
  mole: ['mole'],
  beard: ['beardNeck', 'beardOut', 'beardOutFlow', 'beard', 'beardFlow', 'beardLip', 'beardLipFlow'],
  glasses: ['lensR', 'lensL', 'glassesR', 'glassesL', 'bridge'],
  hat: ['hatBehind', 'hat'],
  earring: ['earring'],
  wear: ['wearBehind', 'wearUnder', 'torso', 'wearOn', 'wear'],
};
/** 選ぶ物が付いている所の層。いっしょに写っていなければ、選ぶ物が何か分からない（耳がかくれた耳かざりは、髪の上に浮いた点に見える） */
const SEAT: Partial<Record<FacePart, readonly LayerKey[]>> = { earring: ['ears'] };
/** 小さい物のページは、細かい格子で数える（TILE_PX だとほくろが 4 画素しか無く、置き場所が少し動いただけで割合が大きくぶれる） */
const FINE: readonly FacePart[] = ['nose', 'cheek', 'mole', 'line', 'earring'];
/** 選ぶ物を測るもとの顔。うしろ髪と、髪に留めるかざりは、前髪のある顔で測る（髪の無い頭では、はげた頭のうしろ髪・描かれないかざりになる） */
const HAIRED: Face = { ...BASE, front: 3 };
const stageOf = (page: TilesPage, v: number): Face => (page.part === 'back' || (page.part === 'hat' && PINNED_HATS.includes(v)) ? HAIRED : BASE);

/** 選ぶ物（own の層）が見えている画素に 1 を付けた絵 */
function ownIn(page: TilesPage, v: number, base: Face, box: Box, res: number, own = OWN[page.part]): Uint8Array {
  const face = tileFace(base, page, v);
  const pic = lookIn(face, box, res);
  const out = new Uint8Array(pic.length);
  if (!own && page.part !== 'bg') {
    const none = lookIn({ ...face, [page.part]: 0 }, box, res);
    for (let i = 0; i < pic.length; i++) if (pic[i] !== none[i]) out[i] = 1;
    return out;
  }
  const mine = new Map<number, number>();
  for (let i = 0; i < pic.length; i++) {
    let yes = mine.get(pic[i]);
    if (yes === undefined) {
      const layers = layersOf[pic[i]];
      mine.set(pic[i], (yes = (own ? layers.some((key) => own.includes(key)) : layers.length === 0) ? 1 : 0));
    }
    out[i] = yes;
  }
  return out;
}
/** 選ぶ物が、タイルの中で見えている画素の数 */
function shown(page: TilesPage, v: number, base: Face, own = OWN[page.part]): number {
  const box = boxOf(tileView(page, v));
  let n = 0;
  for (const on of ownIn(page, v, base, box, (FINE.includes(page.part) ? 2 * TILE_PX : TILE_PX) / box.span, own)) n += on;
  return n;
}

/** layers の紙が、タイルのふち（いちばん外の画素）に接しているか（テスト用） */
export function tileEdges(page: TilesPage, v: number, layers: readonly LayerKey[], face: Face = BASE): boolean {
  const seen = edgeLayers(tileLook(page, v, face));
  return layers.some((key) => seen.has(key));
}
/** タイルのふち（いちばん外の画素）に見えている層 */
function edgeLayers(pic: Int32Array): Set<LayerKey> {
  const ids = new Set<number>();
  for (let k = 0; k < TILE_PX; k++) for (const i of [k, (TILE_PX - 1) * TILE_PX + k, k * TILE_PX, k * TILE_PX + TILE_PX - 1]) ids.add(pic[i]);
  return new Set([...ids].flatMap((id) => layersOf[id]));
}
const layersIn = (pic: Int32Array): Set<LayerKey> => new Set([...new Set(pic)].flatMap((id) => layersOf[id]));
/** タイルの絵に写っている層（テスト用） */
export const tileLayers = (page: TilesPage, v: number, face: Face = BASE): Set<LayerKey> => layersIn(tileLook(page, v, face));

export function tileHides(pages: readonly TilesPage[] = tilePages()): Hidden[] {
  const parts = tilePages().map((p) => p.part);
  return pages.flatMap((page) =>
    Array.from({ length: countOf(page.part) }, (_, tile) => tile).flatMap((tile): Hidden[] => {
      const base = stageOf(page, tile);
      const plain = shown(page, tile, base);
      // なし・描かれない物は、かくれようが無い
      if (!plain) return [];
      const kinds = tileSwaps(page).filter((swaps) => swaps.length === 1 && parts.includes(swaps[0][0])).map(([swap]) => swap);
      // 髪に留めるかざりは、前髪を替えると、留める場所と留められるかが替わる（pairs.ts の ③）
      const swaps = page.part === 'hat' && base === HAIRED ? kinds.filter(([part]) => part !== 'front') : kinds;
      const seat = SEAT[page.part];
      const seated = seat && shown(page, tile, base, seat);
      return swaps.map(([part, kind]) => {
        const face = { ...base, [part]: kind };
        const lost = [1 - shown(page, tile, face) / plain, seated ? 1 - shown(page, tile, face, seat) / seated : 0];
        return { page: page.part, part, kind, tile, lost: Math.max(0, ...lost) };
      });
    }),
  );
}
const covers = (c: Cover, h: Hidden) => c.page === h.page && c.part === h.part && (c.kinds?.includes(h.kind) ?? true) && (c.tiles?.includes(h.tile) ?? true);
export const hideFaults = (hides: readonly Hidden[], allowed: readonly Cover[] = COVERS): Hidden[] =>
  hides.filter((h) => h.lost > HIDE_MAX && !allowed.some((c) => covers(c, h) && h.lost <= c.max));

/** 切れているかを見る広い範囲（枠の外の髪の上・肩のはし・服のすそまで） */
const WIDE: Box = { x: -16, y: -16, span: 150 };
export function tileCuts(pages: readonly TilesPage[] = tilePages()): Cut[] {
  return pages.flatMap((page) => {
    return Array.from({ length: countOf(page.part) }, (_, tile) => tile).flatMap((tile): Cut[] => {
      const { x, y, span } = boxOf(tileView(page, tile));
      const res = TILE_PX / span;
      // 広い範囲の画素のます目を、タイルのます目にそろえる
      const [left, top] = [Math.ceil((x - WIDE.x) * res), Math.ceil((y - WIDE.y) * res)];
      const size = Math.ceil(WIDE.span * res) + 1;
      const box = { x: x - left / res, y: y - top / res, span: size / res };
      const own = ownIn(page, tile, stageOf(page, tile), box, res);
      const out = { top: 0, bottom: 0, left: 0, right: 0 };
      let all = 0;
      own.forEach((on, i) => {
        if (!on) return;
        const [px, py] = [(i % size) - left, Math.floor(i / size) - top];
        all++;
        if (py < 0) out.top++;
        if (py >= TILE_PX) out.bottom++;
        if (px < 0) out.left++;
        if (px >= TILE_PX) out.right++;
      });
      return all ? SIDES.map((side) => ({ page: page.part, tile, side, cut: out[side] / all })) : [];
    });
  });
}
const trims = (t: Trim, c: Cut) => t.page === c.page && t.sides.includes(c.side) && (t.tiles?.includes(c.tile) ?? true);
export const cutFaults = (cuts: readonly Cut[], allowed: readonly Trim[] = TRIMS): Cut[] =>
  cuts.filter((c) => c.cut > CUT_MAX && !allowed.some((t) => trims(t, c) && c.cut <= t.max));

// ---- タイル③「主役」: 選ぶ物が大きく・まん中近くに写る ----
/** 選ぶ物を囲む四角（タイルの一辺を 1 とした割合。左右1組の物は1組で1つ）。写っていなければ null */
export interface Frame {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
/** 囲む四角を測る格子（タイルの一辺の画素の数）。余白 4% とはばの下限を 1% より細かく見る */
const FRAME_PX = 256;
export function tileFrame(page: TilesPage, v: number, face: Face = stageOf(page, v)): Frame | null {
  const box = boxOf(tileView(page, v));
  const own = ownIn(page, v, face, box, FRAME_PX / box.span);
  let [x0, x1, y0, y1] = [FRAME_PX, -1, FRAME_PX, -1];
  own.forEach((on, i) => {
    if (!on) return;
    const [x, y] = [i % FRAME_PX, Math.floor(i / FRAME_PX)];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  });
  return x1 < 0 ? null : { left: x0 / FRAME_PX, right: (x1 + 1) / FRAME_PX, top: y0 / FRAME_PX, bottom: (y1 + 1) / FRAME_PX };
}
/** 選ぶ物のはば ÷ タイルのはばの下限（いちばん小さいはばの種類をのぞいた、中央の種類で測る）。顔の中の小さいパーツと、顔のはばに広がる物だけ */
export const WIDE_MIN: Partial<Record<FacePart, number>> = { nose: 0.25, ear: 0.3, earring: 0.2, eye: 0.7, brow: 0.7, mouth: 0.4, glasses: 0.75, cheek: 0.8, shape: 0.6 };
/** そのページの、中央の種類のはば ÷ タイルのはば（偶数なら大きいほう）。はばが 1% 未満しかちがわない種類は、同じ大きさとみなす */
export function tileWide(page: TilesPage): number {
  const wides = Array.from({ length: countOf(page.part) }, (_, v) => tileFrame(page, v)).flatMap((f) => (f ? [f.right - f.left] : [])).sort((a, b) => a - b);
  const rest = wides.filter((w) => w > wides[0] + 0.01);
  const list = rest.length ? rest : wides;
  return list[Math.floor(list.length / 2)];
}
/** ふちまでの余白の下限（タイルの一辺の割合） */
export const GAP_MIN = 0.04;
/** 余白を求めない辺（理由つき） */
export const OPEN_SIDES: Partial<Record<FacePart, { sides: readonly Side[]; why: string }>> = {
  shape: { sides: ['top'], why: '輪郭の ちがいは あごと ほおに 出る。頭の 上は 10 種とも 同じ形（切れては いない）' },
  back: { sides: ['bottom'], why: '長い髪の すそは 肩より 下へ 続く（TRIMS と 同じ）' },
  wear: { sides: ['left', 'right', 'bottom'], why: '肩の はし・腕・すそは 枠の 外まで 続く。えりと 前を 大きく 見せる' },
  bg: { sides: SIDES, why: '背景は 枠の 外まで 続く' },
};
/** 余白が足りない辺 */
export function thinSides(page: TilesPage, v: number, face?: Face): Side[] {
  const f = tileFrame(page, v, face);
  if (!f) return [];
  const gap = { top: f.top, bottom: 1 - f.bottom, left: f.left, right: 1 - f.right };
  return SIDES.filter((side) => gap[side] < GAP_MIN && !OPEN_SIDES[page.part]?.sides.includes(side));
}

// ---- タイル④「関係ない物を写さない」 ----
/** 選ぶ物のほかに写ってよい層。地（ground）はタイルのふちまで続いてよい面。手がかり（hints）は丸ごと入る物だけ（ふちに接したら違反） */
export interface Scene {
  ground: readonly LayerKey[];
  hints: readonly LayerKey[];
}
const HAIR: readonly LayerKey[] = ['hairBehind', 'hairBehindFlow', 'hairTail', 'hairShoulder', 'hairOver', 'hairShaved', 'hairFill', 'hairFront', 'hairFrontFlow', 'hairFrontFree'];
/** 服を外した体（無地の Tシャツ） */
const BODY: readonly LayerKey[] = ['neck', 'torso', 'wearOn', 'wear'];
const EYES: readonly LayerKey[] = ['eyeR', 'eyeL'];
const BROWS: readonly LayerKey[] = ['browR', 'browL'];
const GLASSES: readonly LayerKey[] = ['lensR', 'lensL', 'glassesR', 'glassesL', 'bridge'];
/** はいけいは人の全体を写すので、表に無い（どの層も写ってよい） */
export const SCENES: Partial<Record<FacePart, Scene>> = {
  front: { ground: ['head', 'neck', ...HAIR], hints: ['ears', 'cheek', 'mole', 'earring', 'nose', 'mouth', ...EYES, ...BROWS] },
  back: { ground: ['head', ...BODY, ...HAIR], hints: ['ears', 'cheek', 'mole', 'earring', 'nose', 'mouth', ...EYES, ...BROWS, ...GLASSES] },
  shape: { ground: BODY, hints: ['ears', 'nose', 'mouth', ...EYES, ...BROWS] },
  ear: { ground: ['head'], hints: [] },
  eye: { ground: ['head'], hints: BROWS },
  brow: { ground: ['head'], hints: EYES },
  nose: { ground: ['head'], hints: [] },
  mouth: { ground: ['head'], hints: [] },
  cheek: { ground: ['head', 'neck'], hints: ['mouth', ...EYES] },
  mole: { ground: ['head', 'neck'], hints: ['mouth', ...EYES] },
  line: { ground: ['head', 'neck'], hints: ['mouth', ...EYES] },
  beard: { ground: ['head', ...BODY], hints: ['ears', 'mouth', ...EYES] },
  glasses: { ground: ['head', 'neck'], hints: ['ears', 'mouth', ...EYES] },
  hat: { ground: ['head', ...BODY, ...HAIR], hints: ['ears', 'cheek', 'mole', 'nose', 'mouth', ...EYES] },
  earring: { ground: ['head'], hints: ['ears'] },
  wear: { ground: ['head', 'neck'], hints: ['mouth'] },
};
/** 関係ない物の写りこみ: 写ってよい層のほかの層が写っている（edge = false）か、手がかりがふちで切れている（edge = true） */
export interface Stray {
  page: FacePart;
  tile: number;
  layer: LayerKey;
  edge: boolean;
}
/** そのページで、選ぶ物を描く層（ほっぺとしわは同じ層） */
const drawnBy = (part: FacePart): readonly LayerKey[] => OWN[part] ?? (part === 'back' ? HAIR : ['cheek']);
function straysOf(page: TilesPage, tile: number, pic: Int32Array): Stray[] {
  const scene = SCENES[page.part];
  if (!scene) return [];
  const mine = drawnBy(page.part);
  const known = [...mine, ...scene.ground, ...scene.hints];
  const extra = [...layersIn(pic)].filter((layer) => !known.includes(layer)).map((layer): Stray => ({ page: page.part, tile, layer, edge: false }));
  const cut = [...edgeLayers(pic)].filter((layer) => scene.hints.includes(layer) && !mine.includes(layer) && !scene.ground.includes(layer)).map((layer): Stray => ({ page: page.part, tile, layer, edge: true }));
  return [...extra, ...cut];
}
export const tileStrays = (page: TilesPage, v: number, face: Face = BASE): Stray[] => straysOf(page, v, tileLook(page, v, face));

// ---- 点検 ----
export function tileAudit(pages: readonly TilesPage[] = tilePages()): TileAudit {
  const all: TileAudit = { faults: [], pairs: {}, bases: {}, used: {}, same: {}, looks: {}, strays: [] };
  for (const page of pages) {
    const n = countOf(page.part);
    const used: string[] = [];
    const same: string[] = [];
    const looks: number[] = [];
    const strays = new Map<string, Stray>();
    const tiles = (base: Face) =>
      Array.from({ length: n }, (_, v) => {
        const face = tileFace(base, page, v);
        used.push(faceId(face));
        const pic = look(face, tileView(page, v));
        looks.push(lookMark(pic));
        for (const stray of straysOf(page, v, pic)) strays.set(`${stray.tile} ${stray.layer} ${stray.edge}`, stray);
        return pic;
      });
    /** その顔で並べるタイルの組（並べないタイルは、押す人の目に入らない） */
    const pairsOf = (base: Face): [number, number][] => {
      const list = shownOf(base, page.part, n);
      return list.flatMap((v, i) => list.slice(i + 1).map((w): [number, number] => [v, w]));
    };
    const plain = tiles(BASE);
    // 既定の顔でも見分けられない組は比べない（いまは1つも無い。tests/auditTiles.test.mjs の COUNTS が確かめる）
    const twins = new Set(pairsOf(BASE).filter(([v, w]) => differ(plain[v], plain[w], TILE_DIFF) < TILE_DIFF).map(String));
    let bases = 0;
    for (const swaps of tileSwaps(page)) {
      const base = { ...BASE, ...Object.fromEntries(swaps) };
      const got = tiles(base);
      // 替えても、どのタイルの絵も既定の顔と同じだった組（替えた物が、タイルに写っていない）
      if (got.every((tile, v) => differ(tile, plain[v], 1) === 0)) same.push(swaps.map((swap) => swap.join(' ')).join(' + '));
      for (const pair of pairsOf(base)) {
        if (twins.has(String(pair))) continue;
        const diff = differ(got[pair[0]], got[pair[1]], TILE_DIFF);
        if (diff < TILE_DIFF) all.faults.push({ page: page.part, swaps, pair, diff });
      }
      bases++;
    }
    all.pairs[page.part] = pairsOf(BASE).length - twins.size;
    all.bases[page.part] = bases;
    all.used[page.part] = used;
    all.same[page.part] = same;
    all.looks[page.part] = looks;
    all.strays.push(...strays.values());
  }
  return all;
}

export const tileFaults = (pages?: readonly TilesPage[]): TileFault[] => tileAudit(pages).faults;
