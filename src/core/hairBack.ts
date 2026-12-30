/**
 * 役割: うしろ髪・サイドの形（純粋なデータ）の入口。前髪（hairFront.ts）と自由に組み合わせる。
 *   behind … 体と顔より後ろ（後ろ髪の面・おだんご）。帽子をかぶると、帽子より上は描かない
 *   tail … うしろ髪の面のすぐ手前で、帽子をかぶっても切らない紙: しっぽ（ポニーテール。切ると、先だけが宙に浮く。深くかぶる帽子では、帽子の下で結ぶ＝hatY。形を作る関数が tail として返す）と、アフロの山に刷るうず（帽子の下の山だけ）
 *   shoulder … 結んで前に下ろした髪（ツインテール・サイドポニー・ひとつ結び・おさげ・三つ編み・編みおろし・えりあし長め）と、耳のうしろから下ろす髪（ハーフアップ）。耳と顔のうしろから出て、服の手前に下がる（顔にはかけない）。
 *     低い位置で結ぶ・編む髪は、うなじ（NAPE）→ 首の横 → 肩の前の順に出る（ほお・口の横から生えて見せない）。帽子が髪を切る高さ（枠の座標で 39 まで）より下で結ぶ
 *   over … サイドの髪・肩にかかる髪・ハーフツインの束（おろした髪の手前に重ねる）。耳の手前・顔の紙のうしろ・服の手前（顔の紙にのる髪は前髪だけ）。
 *     内側のふちは、顔の紙の下まで入れる（SIDE_IN。顔と髪のあいだに、耳の切れはしやすき間を作らない。入れた分は顔の紙が隠す）
 *   束を下ろす結ぶ髪型には結び目（tie。ゴムの帯）・おだんごには巻いた毛のすじ（curls）・編んだ髪には左右交互の目（braid）を必ず見せる
 *   おだんご（おだんご・ハーフアップ・ゆるおだんご・おだんご2つ・低めのおだんご）は、玉1枚 ＋ 影なしのすじ2本だけ（首・ゴム・はみ出す毛先を見せない。付け根は頭〔低めのおだんごはあご〕のうしろ）
 *   結んだ束は、ゴムのすぐ先でしぼられて細く、先へふくらみ、毛先が 2〜3 に分かれる（lock の fork）。根もとがいちばん太い・1本にとがると、垂れ耳・つのに見える
 *   服の手前へ下ろす毛先は、枠（アイコン）の下のはしのちょうどで終わらせない（枠の座標で 97.5 より上で終わるか、103 より下まで続ける）
 *   結ぶ髪型（ポニーテール・おだんご・三つ編みなど。札 slick）は、頭に沿う髪の面（SLICK）を必ず持つ（back が足す）。前髪が無くても、しっぽやおだんごが頭から浮かない
 *   どの層がどこに重なるかは layers.ts で決まる
 *   後ろ髪の面は、前髪の外側の輪郭（TOP）からそのまま下へ続ける（つなぎ目に角を作らない）。
 *   形は hairBack/ に、髪型のまとまりごとの表（番号 → 形を作る関数）で分けてある。髪型を足すときは、合うまとまりの表に1つ足し、性質の札を pattern/sideData.ts・pattern/wornData.ts に1行ずつ書く（ほかの前髪・かぶり物の側は直さない）:
 *     napes（えりあし・ウルフ・サイドだけ）/ bobs（ボブ）/ longs（おろした長い髪・耳かけ・姫カット）/ tails（結ぶ髪・ハーフアップ）/ buns（おだんご）/ braids（編む髪）/ afro（アフロ）/ curly（パーマ・ソバージュ）
 *     strands（毛束・結び目・紙の道具）/ style（形を作る関数の型と、使う色）
 * 入出力: back(kind, color, deep, hatY?, front?, cut?) → { behind, tail, shoulder, over }（color=髪の色・deep=奥の色）/ BACK_NAMES（並びは番号と同じ）
 *   hatY … 深くかぶる帽子が髪を切る高さ（髪の座標）。これを読んで形を変える髪型（fitsHat(kind)）にだけ渡す。ほかは null
 *   front … 頭の上に玉をのせる髪型だけが読む、玉の置き場所の番号（seatFront(kind, front, cradle) の値。前髪の番号ではない）。高く立つ前髪では、玉をその上・横へずらす。省くといつもの場所
 *   cut … 姫カットだけが読む横の髪の切り口の高さ（髪の座標。輪郭で変わる。hairFlow.ts の plankFloor）。省くといつもの高さ
 *   backDeep(kind, color, deep) → うしろ髪の面とその毛束の奥の色（姫カットだけもう1段奥）
 *   cradleOf(kind, front) → 前髪の立つ毛（つんつん）を玉の左右へ分ける並びの番号（0 = 分けない）/ seatFront(kind, front, cradle) → 玉の置き場所の番号（-1 = いつもの場所）
 *   movesTuft(kind, front) → 前髪のはね毛（ぴょこ）を玉の横へ回す角度（度。0 = そのまま）/ tuftBeside(前髪の図形, 角度) → はね毛だけを回した図形
 *   fitsHat(kind) → 帽子の高さに合わせて形を作る髪型か（形を作って比べる）
 *   hasCrown(kind) → 頭の上に髪の面があるか / hasSides(kind) → 帽子の高さ（頭の横）に髪の面があるか（どちらも pattern/sideData.ts の札）
 *   coversEars(kind) → 耳をすっかりかくすか（かくす髪型では、耳の紙を置かない）
 */
import { soft, type Shape } from './geom.ts';
import { AFRO } from './hairBack/afro.ts';
import { BOBS } from './hairBack/bobs.ts';
import { BRAIDS } from './hairBack/braids.ts';
import { BUNS } from './hairBack/buns.ts';
import { CURLY } from './hairBack/curly.ts';
import { LONGS, TUCKS } from './hairBack/longs.ts';
import { NAPES } from './hairBack/napes.ts';
import { sheet } from './hairBack/strands.ts';
import { inkOf, type Styles } from './hairBack/style.ts';
import { HALVES, TAILS } from './hairBack/tails.ts';
import { backSide, panelOf } from './pattern/side.ts';

export { cradleOf, movesTuft, seatFront, tuftBeside } from './hairBack/buns.ts';
export { backDeep } from './hairBack/longs.ts';

export const BACK_NAMES = [
  'なし', 'えりあし', 'ショートボブ', 'ボブ', '内巻きボブ', '外ハネ', 'ミディアム', 'ロング', 'ロングウェーブ', 'ゆる巻き',
  'ポニーテール', 'ひとつ結び', 'ツインテール', 'おさげ', '三つ編み', 'おだんご', 'おだんご2つ', '低めのおだんご', 'アフロ', 'パーマ',
  'ウルフ', 'ロング（耳かけ）', '外ハネ（耳かけ）', '姫カット', 'サイドだけ', 'ハーフアップ', 'サイドポニー', 'くびれミディ', '切りっぱなしボブ', 'えりあし長め',
  'レイヤーロング', '編みおろし', 'ハーフツイン', '前下がりボブ', 'ゆるおだんご', 'ソバージュ',
] as const;

/**
 * 結ぶ髪型の、頭に沿う髪の面（うしろへ引いた髪）。耳の上半分のうしろで終わる:
 *   頭の横を下りて、耳の上の外のふちで耳のうしろへ入り、丸く回って、顔のうしろの点（枠の座標で幅 19.5・高さ 51.5。どの輪郭でも顔の紙のうしろ）で終わる。
 *   紙のいちばん低い所は枠の座標で高さ 53.1（耳のまん中 52.9 のすぐ下）。ふちの線（太さの半分 0.7）をふくめて見えるのは高さ 53.8 まで。
 *   それより下（高さ 54.3 から）へ下げると、あごの細い輪郭で、耳たぶとほおのすき間から髪が小さくのぞく（アフロと同じ決まり）。
 *   下のまっすぐな辺は、顔のうしろ（耳を描かないヘッドホンでも見えない）
 */
const SLICK = 'C79.4 48.8 78.3 54 75.1 55.75 C73.5 56.6 71.3 56 69.6 54.8 L50 54.8';
/** 耳をすっかりかくす髪型（サイドの髪が耳にかぶさる ＝ 横の面を持つ。pattern/sideData.ts）。耳の紙は置かない（髪のふちから、耳の切れはしがのぞかない） */
export const coversEars = (kind: number) => panelOf(kind) !== undefined;
/** 頭の上に髪の面があるか・帽子の高さ（頭の横）に髪の面があるか（サイドだけは、頭の上には無くて、耳の上まで髪がある） */
export const hasCrown = (kind: number) => backSide(kind).crown;
export const hasSides = (kind: number) => backSide(kind).temple;

const STYLES: Styles = { ...NAPES, ...BOBS, ...LONGS, ...TUCKS, ...TAILS, ...HALVES, ...BUNS, ...BRAIDS, ...AFRO, ...CURLY };

export function back(kind: number, c: string, deep: string, hatY: number | null = null, front = -1, cut = panelOf(kind)?.plank?.cut ?? 0): { behind: Shape[]; tail: Shape[]; shoulder: Shape[]; over: Shape[] } {
  const b = STYLES[kind]?.(inkOf(c, deep, hatY, front, cut)) ?? { behind: [], over: [] };
  return { shoulder: [], tail: [], ...b, behind: backSide(kind).slick ? [soft(sheet(SLICK), deep), ...b.behind] : b.behind };
}

/** 帽子に合わせて形を作るかを見る高さ（髪の座標。深くかぶる帽子が髪を切る高さの、上から下まで。1か所だけだと、その高さでたまたま同じ形になる髪型を見落とす） */
const HAT_PROBES: readonly number[] = Array.from({ length: 5 }, (_, i) => 26 + i * 3);
const fits = new Map<number, boolean>();
/** 深くかぶる帽子の高さに合わせて形を作る髪型か（高さを渡して、形が変わるかで決まる）。頭の上のほうで結ぶ髪（ポニーテール・ハーフツイン）は、帽子をかぶると帽子の下（低い所）で結ぶ（結び目が帽子の山をつきぬけない）。雲のふちのアフロは、山を数え直す。draw.ts は、この髪型のときだけ back に帽子の高さを渡す（ほかの髪型は、帽子を替えても同じ紙を使い回す） */
export function fitsHat(kind: number): boolean {
  let fit = fits.get(kind);
  if (fit === undefined) {
    const at = (hatY: number | null) => JSON.stringify(back(kind, '#000000', '#000000', hatY));
    const bare = at(null);
    fits.set(kind, (fit = HAT_PROBES.some((y) => at(y) !== bare)));
  }
  return fit;
}
