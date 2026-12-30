/**
 * 役割: かぶり物の下での性質の札（純粋なデータ）。前髪・かぶり物が、自分の性質だけを書く。相手の番号は書かない。
 *   新しい前髪・かぶり物を足したら、ここに1行足す（足し忘れは型エラー。FRONT_NAMES・HAT_NAMES と数が合わない）。
 * 入出力: WORN_FRONTS[前髪の番号] → WornFront / HAT_SITS[かぶり物の番号] → Sit / HAT_ON_TOP[かぶり物の番号] / WORN_BACKS[うしろ髪の番号] → WornBack（どれも並びは番号と同じ）
 *   使うのは worn.ts（おさめ方）・seat.ts（置き方）・hatUnder.ts（かぶり物の下の絵）・draw.ts。書いてある札と、形から測った寸法だけで決まる
 */
import type { BACK_NAMES } from '../hairBack.ts';
import type { FRONT_NAMES } from '../hairFront.ts';
import { ASYM_WORN, type Tuck } from '../hatFringe.ts';
import type { HAT_NAMES } from '../hats.ts';

/** 名前の一覧と同じ数だけ書く並び（足りない・多いと型エラー） */
type PerItem<T extends readonly unknown[], V> = { readonly [K in keyof T]: V };

export interface WornFront {
  /**
   * 深くかぶる帽子・はちまきの下で:
   *   away … いつもしまう（迷ったらこれ）
   *   edge … 下のふちが1本につながった面の前髪。ふちから下に見える長さが足りる時だけ見せる
   *   own  … 帽子の下専用の形（own の番号）を自分で持つ。ななめに流れる形で、下げずに、平均の高さをゆるくして決める（worn.ts の shows）
   */
  worn: 'away' | 'edge' | 'own';
  own?: number;
  /** まん中が高くなる形（分け目で左右へ分かれる・片側へ流す）: まん中が短くても見せてよい */
  open?: true;
  /** おでこを出す髪: はちまきにしまっても、帯の上のおでこの肌は見せたまま */
  brow?: true;
  /** 頭の上へ細く出る毛（はね毛）がかぶり物で短く切れて、短い棒だけ残る時のおさめ方 */
  stub?: Tuck;
  /** 耳の前の束が、耳をおおうかぶり物で切れる時のおさめ方 */
  ear?: Tuck;
  /** 細い毛束・毛先の根もとが、帯・王冠のふちにくっつく時（ふちが生えぎわをかくす）のおさめ方 */
  root?: Tuck;
  /** 毛のたち方: curl … 巻き毛（しまう時のもみあげも巻く。王冠の下では、巻きの列で切る。頭の上を渡る細い帯では、玉のかたまりと読めるので、おさえずに帯の上へ出す）/ spikes … 上へ立つ毛束（王冠の中から上へ出る） */
  hair?: 'curl' | 'spikes';
}

const AWAY: WornFront = { worn: 'away' };
const EDGE: WornFront = { worn: 'edge' };
const OPEN: WornFront = { worn: 'edge', open: true };
const BROW: WornFront = { worn: 'away', brow: true };
export const WORN_FRONTS: PerItem<typeof FRONT_NAMES, WornFront> = [
  AWAY, // なし
  AWAY, // 坊主
  AWAY, // みじかい
  EDGE, // ぱっつん
  EDGE, // 短いぱっつん
  EDGE, // まるい前髪
  AWAY, // ななめ分け（右流し）
  AWAY, // ななめ分け（左流し）
  AWAY, // センター分け
  OPEN, // 長め
  AWAY, // 七三分け
  EDGE, // マッシュ
  { worn: 'away', root: { lift: -1 } }, // シースルー: すき間の上のはしを、ふちから離す（ふちまで届くと房飾りに見える）
  BROW, // アップバング
  { worn: 'away', hair: 'spikes' }, // つんつん
  BROW, // オールバック
  AWAY, // M字
  BROW, // おでこ広め
  { worn: 'away', hair: 'curl' }, // くるくる
  AWAY, // ギザギザ
  { worn: 'own', own: ASYM_WORN, ear: { lift: 0.75 } }, // アシメ: 長い側の先を、耳あてのふちより上で終わらせる（ほおへつめの形に出さない）
  OPEN, // ながし前髪
  BROW, // おでこ出し
  { worn: 'edge', stub: { as: 5 } }, // ぴょこ: はね毛の無い同じ前髪（まるい前髪）
  OPEN, // ふたつ分け
  AWAY, // ツーブロック
  { worn: 'away', root: { as: 17 } }, // ベリーショート: 短い毛先の無い、同じ高さの生えぎわ（おでこ広め）
  EDGE, // ななめぱっつん
  AWAY, // 七三分け（逆）
  EDGE, // 重めぱっつん
  AWAY, // ソフトモヒカン
  AWAY, // センターパート
  AWAY, // コンマヘア
  { worn: 'away', ear: { as: 2 } }, // 顔まわり: 顔の横の束の無い、同じ毛先の前髪（みじかい）
  AWAY, // ツイストパーマ
  AWAY, // かきあげ
];

/**
 * かぶり物の、頭へののり方:
 *   deep … 深くかぶる（ふちより上の髪は全部かくれる。hats.ts の hatY がある物）
 *   band … 額に巻く帯（上にも下にも髪が見える）
 *   arch … 頭の上を左右に渡る帯
 *   ring … 頭のてっぺんにのる輪（髪は輪の中を通って上へ出てよい。輪の外の横へは出さない）
 *   pin  … 髪の一部に留める物（前髪は変えない） / none … なし
 */
export type Sit = 'none' | 'deep' | 'band' | 'arch' | 'ring' | 'pin';
export const HAT_SITS: PerItem<typeof HAT_NAMES, Sit> = [
  'none', // なし
  'deep', // キャップ
  'deep', // ニット帽
  'deep', // ポンポンニット
  'deep', // バケットハット
  'deep', // 麦わら帽子
  'deep', // ベレー帽
  'arch', // カチューシャ
  'pin', // リボン
  'pin', // ヘアピン
  'pin', // 花かざり
  'arch', // ヘッドホン
  'band', // はちまき
  'deep', // 学生帽
  'deep', // 角帽
  'ring', // 王冠
  'deep', // 中折れハット
  'deep', // キャスケット
  'deep', // うしろ向きキャップ
  'arch', // ヘアバンド
];

/** 深くかぶらない物のうち、頭のてっぺんの髪にのる物（横を刈った髪でも、上に髪があれば髪の大きさ・高さで置く）。ほかの物は、頭の横・刈った面にじかに付く（横を刈った髪では、頭の大きさで置く） */
export const HAT_ON_TOP: PerItem<typeof HAT_NAMES, boolean> = [
  false, // なし
  false, // キャップ
  false, // ニット帽
  false, // ポンポンニット
  false, // バケットハット
  false, // 麦わら帽子
  false, // ベレー帽
  true, // カチューシャ
  false, // リボン
  false, // ヘアピン
  false, // 花かざり
  false, // ヘッドホン
  false, // はちまき
  false, // 学生帽
  false, // 角帽
  true, // 王冠
  false, // 中折れハット
  false, // キャスケット
  false, // うしろ向きキャップ
  true, // ヘアバンド
];

/** うしろ髪の、かぶり物の下での性質: tucked … 耳にかけてまっすぐ下ろす（耳は見えるが、もみあげのすぐとなりにまっすぐな髪が下りている）/ frizz … 細かい縮れ（巻き毛の前髪も、細かい縮れにする。hairFront.ts の afro） */
export type WornBack = 'tucked' | 'frizz' | undefined;
const NO = undefined;
export const WORN_BACKS: PerItem<typeof BACK_NAMES, WornBack> = [
  NO, // なし
  NO, // えりあし
  NO, // ショートボブ
  NO, // ボブ
  NO, // 内巻きボブ
  NO, // 外ハネ
  NO, // ミディアム
  NO, // ロング
  NO, // ロングウェーブ
  NO, // ゆる巻き
  NO, // ポニーテール
  NO, // ひとつ結び
  NO, // ツインテール
  NO, // おさげ
  NO, // 三つ編み
  NO, // おだんご
  NO, // おだんご2つ
  NO, // 低めのおだんご
  'frizz', // アフロ
  NO, // パーマ
  NO, // ウルフ
  'tucked', // ロング（耳かけ）
  'tucked', // 外ハネ（耳かけ）
  NO, // 姫カット
  NO, // サイドだけ
  'tucked', // ハーフアップ
  NO, // サイドポニー
  NO, // くびれミディ
  NO, // 切りっぱなしボブ
  NO, // えりあし長め
  NO, // レイヤーロング
  NO, // 編みおろし
  NO, // ハーフツイン
  NO, // 前下がりボブ
  NO, // ゆるおだんご
  NO, // ソバージュ
];
