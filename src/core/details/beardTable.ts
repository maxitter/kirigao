/**
 * 役割: ひげの名前の表と、ひげの種類をまたいで使う決まり（寸法・種類のグループ）。
 * 入出力: BEARD_NAMES（並びは番号と同じ）/ BEARD_CARDS[ひげの番号] → BeardCard（札。ひげを足したら1行足す。足し忘れは型エラー）/ 札から作る種類のグループ JAW_BEARDS・MOUTH_BEARDS・COLLAR_BEARDS・LIP_BEARDS / 口まわりの寸法（MOUTH_CLEAR・BEARD_ROOM は draw.ts の layout も使う）。値だけで、関数は無い
 */

/**
 * ひげの品ぞろえ: よく見かける形を先にそろえる（めずらしい形は足さない）。
 *   無精ひげ3種（全体・こいめ・口のまわり）/ 口ひげ2種 / あごのひげ2種 / 口ひげとあごひげ / 口のまわり / ライン / フル / 長い
 */
export const BEARD_NAMES = ['なし', '無精ひげ', 'うすい口ひげ', '口ひげ', 'あごひげ', 'ライン', 'フルひげ', '長いひげ', '口ひげとあごひげ', '口のまわり', '無精ひげ（口のまわり）', '無精ひげ（こいめ）', 'あご先のひげ'] as const;

/** ひげの性質の札。相手（口・服）の番号は書かない */
export interface BeardCard {
  /** あご・ほおに紙がある（口ひげだけの物は付けない）: 口の下に、ひげの分をあける（draw.ts の layout） */
  jaw?: true;
  /** 口をかこむ（ひげの紙が口の両わきの肌をおおう）: えくぼ（肌の影）は描かない（ひげの紙の上に口の色の線がのる） */
  mouth?: true;
  /** 口ひげがある（鼻の下に、口と別の紙を置く）: 鼻・口・めがねと押し合う */
  lip?: true;
  /** 服のえりの高さ（hem・dip）で形が変わる: draw.ts が、このひげの顔でだけえりの高さを渡す */
  collar?: true;
}
/** 無精ひげ: 毛の点だけなので、えりには合わせない */
const STUBBLY: BeardCard = { jaw: true, mouth: true };
const CHIN: BeardCard = { jaw: true, collar: true };
const AROUND: BeardCard = { jaw: true, mouth: true, collar: true };
/** 名前の一覧と同じ数だけ書く並び（足りない・多いと型エラー） */
type PerItem<T extends readonly unknown[], V> = { readonly [K in keyof T]: V };
export const BEARD_CARDS: PerItem<typeof BEARD_NAMES, BeardCard> = [
  {}, // なし
  STUBBLY, // 無精ひげ
  { lip: true }, // うすい口ひげ
  { lip: true }, // 口ひげ
  CHIN, // あごひげ
  CHIN, // ライン
  AROUND, // フルひげ
  AROUND, // 長いひげ
  { ...CHIN, lip: true }, // 口ひげとあごひげ
  AROUND, // 口のまわり
  STUBBLY, // 無精ひげ（口のまわり）
  STUBBLY, // 無精ひげ（こいめ）
  CHIN, // あご先のひげ
];
const having = (card: keyof BeardCard): readonly number[] => (BEARD_CARDS as readonly BeardCard[]).flatMap((c, kind) => (c[card] ? [kind] : []));

/** あごのひげ・ライン（口を囲まないひげ）は、口の下をこれだけ空ける（頭の座標） */
export const MOUTH_CLEAR = 0.9;
/**
 * あご・ほおにひげのある顔では、口の下のはしを、あごの先よりこれだけ上までにする（口の下に、ひげの分をあける。置き場所の式 draw.ts の layout が使う）。
 *   めがね・鼻とゆずり合って足りない顔では、口がこれより下がる。そのときは、ひげの方が小さくなる（口にはかからない）
 */
export const BEARD_ROOM = 4.2;
/**
 * 口をよける穴の下のふちは、あごのふちよりこれだけ上まで（口の下〜あごのふちに、ひげの帯を残す。あごのまん中でひげが途切れない）。
 *   口があごの近くにある顔では、帯は口のふち＋あきまで細くなる。それでも BAND_HARD は残す（そのぶん、あきが HOLE_CLEAR より狭くなる。口の紙にはかからない）
 */
export const BAND_HARD = 0.4;
/** 口を囲むひげ（無精ひげ・フル・長い・口のまわり）が、口の紙の外に見せる肌の太さ。くちびるの形のまま、細くひとまわり（広いと、小さく見たときに大きく開けた口・歯に、こいひげではシールの白い切り口に見える） */
export const HOLE_CLEAR = 0.15;
/** 口の上がわだけは、肌をこれまでせばめる（口ひげはくちびるのすぐ上まで生える。上下とも同じ太さでひとまわり見えると、口を切り抜いたように見える）。口の角へ向けて HOLE_EASE の間で HOLE_CLEAR に戻す */
export const HOLE_TOP = 0.1;
export const HOLE_EASE = 1.4;
/** 口ひげだけのひげの下のふちと、口の上のふちの間に見せる肌の太さ */
export const LIP_SKIN = 0.5;
/** 口ひげの下のふちと、口の上のふちの間に、これだけあける（口が口ひげにかかる顔では、口ひげをそのぶん上げる。頭の座標） */
export const LIP_GAP = 0.2;
/** 札 jaw・mouth・collar・lip のあるひげの番号（小さい順） */
export const [JAW_BEARDS, MOUTH_BEARDS, COLLAR_BEARDS, LIP_BEARDS] = [having('jaw'), having('mouth'), having('collar'), having('lip')];
/** 口の上（鼻の下）に残すひげの太さ・口の角の横に残すひげの太さ */
export const LIP_BAND = 1.7;
export const SIDE_BAND = 1.9;
/** もみあげの上のはし（頭の座標。耳の上のはしの少し上）。髪のある頭では前髪の下に入り、髪の無い頭ではとがって終わる */
export const BURN_TOP = 47.4;
/** あごの下へ出る紙: 上のはしを、輪郭のふちからこれだけ内側へ入れる（あごの紙とすき間を作らない）。下は、毛先のふぞろいなふち */
export const BRIM_IN = 1.2;
/** あごの紙の色は、あごの下へ出る紙のある所では、輪郭のふちのこれだけ内側で終わらせる（顔の紙の切り抜きの線と重ねない。重ねると、あごの線が毛束の上にうっすら見える） */
export const SEAM = 0.15;
/** えり（立ちえり）が、あごの下へ出る毛先のいちばん下からこれより近い顔では、毛先とえりの間を首にかかる分で埋める（首を細く残さない。枠の座標） */
export const COLLAR_NEAR = 1;
/** 長いひげ（えりの高さに合わせて長さを決める、ただ1つのひげ） */
export const LONG_BEARD = 7;
