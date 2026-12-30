/**
 * 役割: 髪どうしを重ねる時の性質（純粋なデータ）。うしろ髪は「頭のどこに面があるか・横の面」、前髪は「横の終わり方・刈り方」の、自分の性質だけを書く。相手の番号は書かない。
 *   新しいうしろ髪・前髪を足したら、ここに1行足す（足し忘れは型エラー。BACK_NAMES・FRONT_NAMES と数が合わない）。
 *   合うかどうかは、足した1つだけで調べられる（tests/pattern-side.test.mjs）
 * 入出力: BACK_SIDES[うしろ髪の番号] → BackSide / FRONT_ENDS[前髪の番号] → FrontEnd（どちらも並びは番号と同じ。座標は髪の座標・右半分）
 *   読むのは side.ts。横の面は hairBack/（紙の外のふち）と hairFlow/join.ts（つなぎの紙）が、終わり方は hairFlow/ が使う。組み合わせの決まり（pairs.ts）・おまかせの顔（random.ts）も、ここの札で決まる
 */
import type { BACK_NAMES } from '../hairBack.ts';
import type { FRONT_NAMES, HAIRLINES } from '../hairFront.ts';

/** 名前の一覧と同じ数だけ書く並び（足りない・多いと型エラー） */
type PerItem<T extends readonly unknown[], V> = { readonly [K in keyof T]: V };

// ---- うしろ髪 ----
/** (79.2, 43)（side.ts の SHOULDER。頭の丸みの終わり）から続く3次曲線の、残り3点 */
export type Curve = readonly [x1: number, y1: number, x2: number, y2: number, x: number, y: number];
/** 水平に切る板（姫カット）。ほおの手前に下ろし、顔のふちへ合流させない */
export interface Plank {
  /** 切り口のいつもの高さ / ほおの広い輪郭で下げてよい上限（join.ts の plankFloor） */
  cut: number;
  drop: number;
  /** 切り口の、内のふちの x・外のふちの x */
  inner: number;
  outer: number;
  /** 切り口の内の角 → 内のふちの合流点 (71.9, 56) */
  rise: string;
}
/** 耳をかくす横の面 */
export interface SidePanel {
  /**
   * 外のふち。hairBack/ の横の紙（side.ts の outer）も、つなぎの紙も、この線から作る。
   *   横の紙のふちが1本の曲線でない髪型（波・はしの動く板・手前に別の束）だけは、つなぎが下りる線（ふちより外へ出さない）。横の紙は自分の線で描く
   */
  edge: Curve;
  /** つなぎが、外のふちに沿って下りる所（曲線のはじめから 0〜1） */
  along: number;
  /** つなぎの下の閉じ方: 沿い終わった点 → 内のふちの合流点 (71.9, 56)。書かなければ、内へ細くなって消える（join.ts） */
  close?: string;
  /**
   * 面が顔の横（顔のふちのすぐ外）をおおっている、下のはしの高さ。ほおをおおう紙（cover.ts の hugCover）は、これより下へ出さない（うしろ髪のすその下に、毛束だけがたれて見える）。
   *   面のいちばん低い所より上を書く。毛先がほおの高さで内へ入る短い髪は、毛先の手前まで
   */
  low: number;
  plank?: Plank;
}
export interface BackSide {
  /** 頭の上に髪の面があるか / 帽子の高さ（頭の横）に髪の面があるか */
  crown: boolean;
  temple: boolean;
  /** 横をおろして耳をすっかりかくす髪型だけ: 横の面。あれば、耳の紙を置かず、前髪とつなぎの紙でつなぐ */
  panel?: SidePanel;
  /** 面に重ねる毛束（hairFlow/behind.ts）: まっすぐ・波うつ。無ければ重ねない */
  strands?: 'down' | 'wave';
  /** うしろへ引いて結ぶ髪: 頭に沿う髪の面（hairBack.ts の SLICK）を、いちばん奥に敷く（結び目・玉だけが、頭から浮かない） */
  slick?: true;
  /** 頭ぜんたいが巻き毛: 巻いた前髪（FrontEnd の curly）とだけ重ねる（まっすぐな前髪だと、もこもこの手前に髪のかぶとをのせたように見える。pairs.ts） */
  curly?: true;
}

/** 頭の上にも横にも面がある */
const OVER: BackSide = { crown: true, temple: true };
/** 結ぶ髪（横の面も、面の毛束も無い） */
const SLICKED: BackSide = { ...OVER, slick: true };
/** 頭ぜんたいの巻き毛（面の毛束は無い） */
const CURLED: BackSide = { ...OVER, curly: true };
const LOOSE: BackSide = { ...OVER, strands: 'down' };
const BARE: BackSide = { crown: false, temple: false };
const down = (panel: SidePanel): BackSide => ({ ...LOOSE, panel });
const wavy = (panel: SidePanel): BackSide => ({ ...LOOSE, strands: 'wave', panel });

export const BACK_SIDES: PerItem<typeof BACK_NAMES, BackSide> = [
  BARE, // なし
  BARE, // えりあし
  // ショートボブ: 毛先がほおの高さで終わるので、ほおをおおう紙は毛先の手前まで（足さないと、こめかみのすぐ下で肌が外へふくらみ、目の横がくびれて見える。ほおの広い輪郭では足されない ＝ その髪型の形）
  down({ edge: [79.2, 50.5, 79.1, 59, 76.4, 64.2], along: 1, close: 'C75.15 64.96 73.59 65.63 71.61 66.17 C71.7 62 71.8 59 71.9 56', low: 66 }),
  down({ edge: [79.4, 55, 80.8, 68, 77, 77], along: 0.84, low: 79 }), // ボブ
  down({ edge: [79.44, 50.2, 81.47, 61.88, 79, 70.77], along: 1, low: 76 }), // 内巻きボブ
  down({ edge: [79.3, 53, 79.6, 60, 78.8, 64.4], along: 1, low: 76 }), // 外ハネ
  down({ edge: [79.34, 52.52, 80.3, 62.5, 80.47, 71.69], along: 1, low: 85 }), // ミディアム
  down({ edge: [79.4, 58, 82.2, 82, 80.8, 101], along: 0.48, close: 'L73.90 73.42 C73.18 67.20 72.42 61.20 71.9 56', low: 100 }), // ロング
  wavy({ edge: [79.2, 49, 82.4, 52, 84.2, 59], along: 0.8, low: 100 }), // ロングウェーブ
  wavy({ edge: [79.2, 49, 82.6, 52, 84.5, 59], along: 0.8, low: 92 }), // ゆる巻き
  SLICKED, // ポニーテール
  SLICKED, // ひとつ結び
  SLICKED, // ツインテール
  SLICKED, // おさげ
  SLICKED, // 三つ編み
  SLICKED, // おだんご
  SLICKED, // おだんご2つ
  SLICKED, // 低めのおだんご
  CURLED, // アフロ
  CURLED, // パーマ
  // ウルフ: 毛先の手前まで（ショートボブと同じ）。65 より下げると、まんまる × マッシュ・アップバングで、紙の終わりに角が出る
  down({ edge: [79.3, 51, 80.2, 58, 75.6, 67.4], along: 1, close: 'C74.8 63.4 72.5 61 71.9 56', low: 65 }),
  LOOSE, // ロング（耳かけ）
  LOOSE, // 外ハネ（耳かけ）
  // 姫カット: 横の紙の外のふちは、下のはしが切り口といっしょに動くので、longs.ts が自分の線で描く。切り口は水平（内がわほど低いななめにすると、ほおの広い輪郭で、角の下に肌の三角がのぞく）
  down({ edge: [79.2, 51, 79, 59, 77.8, 66], along: 1, low: 67, plank: { cut: 67.2, drop: 3.6, inner: 71.7, outer: 77.6, rise: 'C71.7 62 71.8 59 71.9 56' } }),
  { ...BARE, temple: true }, // サイドだけ
  LOOSE, // ハーフアップ
  SLICKED, // サイドポニー
  down({ edge: [79.4, 53, 80.8, 62, 78, 70], along: 1, low: 87 }), // くびれミディ
  down({ edge: [79.2, 52, 79.4, 62, 79.2, 72.4], along: 0.94, low: 73 }), // 切りっぱなしボブ
  BARE, // えりあし長め
  down({ edge: [79.4, 50, 81, 55, 81.4, 62], along: 1, close: 'C79.4 66 75.6 69 73.6 65 C72.6 62 72.1 59 71.9 56', low: 100 }), // レイヤーロング
  SLICKED, // 編みおろし
  // ハーフツイン: 結んだ束が横の髪のすぐ外を下りるので、つなぎは束をおおわないよう、まっすぐ短く下ろす（横の紙は longs.ts の mediumSide）
  down({ edge: [79.2, 48, 79.2, 53, 79.2, 58], along: 1, low: 91 }),
  down({ edge: [79.4, 51, 80.8, 60, 79.2, 68], along: 1, low: 73 }), // 前下がりボブ
  SLICKED, // ゆるおだんご
  // ソバージュ: 横の紙の外のふちは細かい波（curly.ts の crimp）。つなぎは波の谷に合わせて、まっすぐ短く下ろす
  wavy({ edge: [79.2, 45, 79.3, 47, 79.4, 50], along: 1, close: 'C77.4 60.6 76.6 66 74.8 69.8 C73.4 66 72.4 61 71.9 56', low: 92 }),
];

// ---- 前髪 ----
/**
 * 前髪の横の終わり方（つなぎの紙の内のふちの、上のはしの形）:
 *   curl  … 巻き毛・刈った髪・髪なし。つなぎの紙は要らない
 *   lock  … 横の毛束の先で終わる（ふつうの前髪）
 *   comb  … とかし上げて生えぎわを見せる。生えぎわの線から1本で続け、いちばん下の毛束の切れはしを上までおおう（生えぎわの終わりで段を作ると、目の横がくびれて電球の形に見える）
 *   arc   … 下のふちの弧が、そのまま横の髪のたてのふちに変わる
 */
export type End = 'curl' | 'lock' | 'comb' | 'arc';
export interface FrontEnd {
  end: End;
  /** 頭に沿ってうすい髪: もみあげを顔のふちで終える・うしろ髪の面やかぶり物と組む時は、ほかの前髪と同じ厚みにする */
  thin?: true;
  /** 頭ぜんたいを短く刈った髪（頭の紙より外へふくらまない）: うしろ髪を重ねない（刈った頭に長い髪を付けたように見える。pairs.ts）・かぶり物は頭の大きさで置く（hairFront.ts の isFlatFront） */
  cropped?: true;
  /** 上の髪に、頭に沿う低い形（hairFront.ts の front の low）を持つ: うしろ髪の頭の面も深い帽子も無い時は、その形で描く（横に髪が無いと、ふつうの高さでは頭がたてに長く見える） */
  low?: true;
  /** 巻いた前髪: 頭ぜんたいが巻き毛のうしろ髪（BackSide の curly）と重ねてよい */
  curly?: true;
  /** 似合ううしろ髪の長さ（短い・長い）。おまかせの顔（random.ts）が選ぶ時だけに使う。無ければ、どれとも組む */
  suits?: 'short' | 'long';
}
/** とかし上げる前髪の番号（文字）。生えぎわの線（hairFront.ts の HAIRLINES）を持つ前髪と、必ず同じ（ちがうと型エラー） */
type Combed = `${keyof typeof HAIRLINES}`;
type FrontEnds<T extends readonly unknown[]> = { readonly [K in keyof T]: K extends Combed ? FrontEnd & { end: 'comb' } : FrontEnd & { end: Exclude<End, 'comb'> } };

const LOCK = { end: 'lock' } as const;
const COMB = { end: 'comb' } as const;
const CURL = { end: 'curl' } as const;
export const FRONT_ENDS: FrontEnds<typeof FRONT_NAMES> = [
  CURL, // なし
  { end: 'curl', cropped: true }, // 坊主
  { end: 'lock', suits: 'short' }, // みじかい
  LOCK, // ぱっつん
  LOCK, // 短いぱっつん
  LOCK, // まるい前髪
  LOCK, // ななめ分け（右流し）
  LOCK, // ななめ分け（左流し）
  LOCK, // センター分け
  LOCK, // 長め
  LOCK, // 七三分け
  { end: 'arc' }, // マッシュ
  LOCK, // シースルー
  COMB, // アップバング
  { end: 'lock', suits: 'short' }, // つんつん
  COMB, // オールバック
  COMB, // M字
  COMB, // おでこ広め
  { end: 'curl', curly: true }, // くるくる
  LOCK, // ギザギザ
  LOCK, // アシメ
  LOCK, // ながし前髪
  COMB, // おでこ出し
  LOCK, // ぴょこ
  LOCK, // ふたつ分け
  { end: 'lock', low: true }, // ツーブロック
  { end: 'lock', thin: true, suits: 'short' }, // ベリーショート
  LOCK, // ななめぱっつん
  LOCK, // 七三分け（逆）
  LOCK, // 重めぱっつん
  { end: 'lock', cropped: true }, // ソフトモヒカン
  LOCK, // センターパート
  { end: 'lock', suits: 'short' }, // コンマヘア
  { end: 'lock', suits: 'long' }, // 顔まわり
  { end: 'lock', curly: true, suits: 'short' }, // ツイストパーマ
  { end: 'comb', suits: 'long' }, // かきあげ
];
