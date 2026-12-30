/**
 * 役割: 髪の「毛束の紙」の流れ（純粋なデータ）の入口。髪の土台の形（hairFront.ts・hairBack.ts）の上に、葉っぱ形の紙を何枚も重ねて、髪の流れを作る。
 *   毛束は土台の形で切り抜いて描くので、どの髪型でも外側の形は変わらない。1枚ずつ影が付き、重なりが髪の筋に見える。
 *   前髪の決まり:
 *     ・毛束の明るさは、左右でかたよらせない。左右対称の髪は、左右の同じ位置の毛束を1枚の紙（1つのパス）にする（色も重なり順もそろう・図形の数も減る）
 *     ・毛束の根もとの切り口を見せない。上の輪郭の外から始める（切り抜きでかくれる）か、ほかの毛束の下に入れる
 *     ・おでこを出す髪は、生えぎわから毛束を立ち上げて、土台のふち（下敷きの細い帯）をかくす。根もとの列がそのまま生えぎわに見える
 *     ・もみあげの先は、土台の先と下敷きの先を1本の毛束（SIDE）でおおって、1つの先に見せる
 *   中身は hairFlow/ に、役割ごとに分けてある:
 *     sheet（土台の道具）/ sides（もみあげ・横の髪・ふち）/ short（ベリーショート）/ fringe（切りそろえた前髪）/ tufts（毛先で下のふちを作る前髪・シースルー）/
 *     comb（とかし上げる髪）/ spikes（つんつん）/ parted（分け目から流す髪・センターパート・アシメ）/ faceLock（顔まわりの束）/
 *     faceEdge（顔のふちに沿わせる線）・cover（ほおをおおう紙）・join（うしろ髪とのつなぎ）・joined（横をおろしたうしろ髪と組む時の並び）/ cap（on の表）・free（free の表）/ behind（うしろ髪）
 * 入出力: frontFlow(kind, color, layer, joined?) → { on: 前髪の土台の形に収めて重ねる毛束, free: 土台からはみ出しておでこに垂れる毛束・もみあげ }
 *           joined = 横をおろしたうしろ髪と重ねるとき true（横の先をうしろ髪の横の面へつなぐ紙を、いちばん手前に足す）
 *           deep = 生えぎわから立てる前髪（つんつん）だけ: 根もとがはちまきの帯の中まで下りる毛束（DEEP。hatUnder.ts が使う）
 *   backFlow(kind, color, layer) → うしろ髪の面に重ねる毛束
 *   plankFloor(back, shape) → 水平に切る横の髪（姫カット）の切り口の高さ（髪の座標。ほかの髪型は undefined）
 *   color・layer … 毛束の紙の色（交互に使う。前髪は2色のまん中の色も使う）。どちらも頭の座標。流れの無い髪型（坊主・なしなど）は空の配列
 */
import { mix, type Shape } from './geom.ts';
import { paint, STRANDS } from './hairFlow/behind.ts';
import { FRONT, FRONT_JOINED } from './hairFlow/cap.ts';
import { FREE } from './hairFlow/free.ts';
import { join } from './hairFlow/join.ts';
import { joinedSheets } from './hairFlow/joined.ts';
import type { Sheet } from './hairFlow/sheet.ts';
import { shaped, thickSheets } from './hairFlow/short.ts';
import { SIDE } from './hairFlow/sides.ts';
import { cradled, DEEP } from './hairFlow/spikes.ts';
import { backSide, endOf, panelOf } from './pattern/side.ts';

/** 水平に切る横の髪の、切り口の高さ（draw.ts が、うしろ髪の横の髪もこの高さで切る） */
export { plankFloor } from './hairFlow/join.ts';

/** 毛束の紙に色を付ける。色は、髪の色・明るさの違う色・そのまん中（Sheet の tone の順） */
const paper = (sheets: Sheet[] | undefined, c: string, layer: string): Shape[] => {
  const colors = [c, layer, mix(c, layer, 0.5)] as const;
  return (sheets ?? []).map((s) => ({ k: 'p', d: s.d, f: colors[s.tone], s: colors[s.tone], w: s.w ?? 0.4, ...(s.lift === undefined ? {} : { lift: s.lift }), ...(s.within ? { within: s.within } : {}) }));
};

/** joined = 横をおろしたうしろ髪と重ねる（つなぎの紙を足す）/ back = うしろ髪の番号（つなぎの外のふちを合わせる）/ thick = ベリーショートをほかの前髪と同じ厚みで描く / drop = 前髪の層を帽子のために上げた分（髪の座標。つなぎは上げない）/ cradle = 頭の上の玉の左右へ毛先を分けたつんつんの並び（hairFront.ts の CRADLES。0 = いつもの） */
export const frontFlow = (kind: number, c: string, layer: string, joined = false, back = 3, thick = false, drop = 0, shape = 0, cradle = 0): { on: Shape[]; free: Shape[]; hold: Shape[]; deep?: Shape[] } => ({
  on: paper((joined ? FRONT_JOINED[kind] : undefined) ?? FRONT[kind], c, layer),
  free: paper(joined ? joinedSheets(kind, panelOf(back), drop, shape, cradle) : cradle ? cradled(cradle) : thick ? thickSheets(FREE[kind] ?? []) : shaped(FREE[kind], shape), c, layer),
  hold: joined && endOf(kind).end !== 'curl' ? paper([{ ...SIDE, lift: 0 }, ...join('lock', panelOf(back), drop, shape)], c, layer) : [],
  ...(DEEP[kind] ? { deep: paper(DEEP[kind], c, layer) } : {}),
});
/** うしろ髪の面に重ねる毛束 */
export const backFlow = (kind: number, c: string, layer: string): Shape[] => {
  const { strands } = backSide(kind);
  return paint(strands && STRANDS[strands], c, layer);
};
