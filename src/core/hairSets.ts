/**
 * 役割: 「かみがた」（画面の札は「セット」）= よくある髪型をまるごと1回で選ぶ一覧（前髪とうしろ髪の組）。
 *   「まえがみ」「うしろがみ」は絵の作り（重ねる紙）の分け方で、坊主・ツーブロック・アフロのような髪型まるごとの物が両方に混ざっている。
 *   自分の髪を言うときの言葉（ショート・ボブ・ポニーテール…）で先に選べるようにし、まえがみ・うしろがみはそこから細かく変える所にする。
 * 入出力:
 *   HAIR_SETS: readonly HairSet[] … { name, front, back }。並びはよくある形を先に（短い → ボブ・ミディアム → ロング → 結ぶ → 巻き・そのほか）。
 *     どの組も、組み合わせの決まり（pairs.ts の wornFace）を通しても前髪・うしろ髪が変わらない（選んだとおりに絵になる）。同じ組は2つ無い
 *   withHairSet(face, i) → その髪型にした顔（前髪とうしろ髪だけを替える。色・かぶり物・ほかのパーツはそのまま）
 *   pickHairSet(face, i) → 押したあとの顔。印の付いた髪型（hairSetOf(face) === i）を押した時は、同じ顔をそのまま返す（絵が変わらないのに履歴だけ増やさない。かくれたうしろ髪の番号も残る）。ほかは withHairSet と同じ
 *   hairSetOf(face) → いまの絵と同じ髪型の番号（描く顔 wornFace の前髪・うしろ髪が同じ組）。無ければ -1（まえがみ・うしろがみで細かく変えた髪）
 * テスト: tests/hairSets.test.mjs
 */
import { whole, type Face } from './code.ts';
import { wornFace } from './pairs.ts';

/** A ready-made hairstyle: bangs and back hair. */
export interface HairSet {
  name: string;
  front: number;
  back: number;
}

const set = (name: string, front: number, back: number): HairSet => ({ name, front, back });

/** The ready-made hairstyles. */
export const HAIR_SETS: readonly HairSet[] = [
  // 短い髪
  set('ショート', 2, 0), set('マッシュ', 11, 0), set('センターパート', 31, 0), set('ツーブロック', 25, 0),
  set('ななめ分け', 6, 0), set('七三分け', 10, 0), set('アップバング', 13, 0), set('ベリーショート', 26, 0),
  set('坊主', 1, 0), set('ソフトモヒカン', 30, 0), set('コンマヘア', 32, 0), set('オールバック', 15, 0),
  set('ぱっつんショート', 3, 0), set('つんつん', 14, 0), set('ウルフ', 2, 20), set('えりあし長め', 9, 29),
  // ボブ・ミディアム
  set('ショートボブ', 6, 2), set('ボブ', 3, 3), set('内巻きボブ', 12, 4), set('切りっぱなしボブ', 8, 28),
  set('前下がりボブ', 21, 33), set('外ハネ', 21, 5), set('ミディアム', 12, 6), set('くびれミディ', 33, 27),
  // ロング
  set('ロング', 3, 7), set('センター分けロング', 8, 7), set('レイヤーロング', 35, 30), set('姫カット', 29, 23),
  set('ロングウェーブ', 21, 8), set('ゆる巻き', 12, 9), set('ソバージュ', 8, 35), set('ハーフアップ', 5, 25),
  // 結ぶ
  set('ポニーテール', 12, 10), set('ひとつ結び', 22, 11), set('サイドポニー', 21, 26), set('おだんご', 3, 15),
  set('ゆるおだんご', 8, 34), set('低めのおだんご', 21, 17), set('おだんご2つ', 4, 16), set('ツインテール', 3, 12),
  set('ハーフツイン', 3, 32), set('おさげ', 12, 13), set('三つ編み', 5, 14),
  // 巻き・そのほか
  set('ツイストパーマ', 34, 0), set('パーマ', 18, 19), set('アフロ', 18, 18), set('サイドだけ', 0, 24), set('スキンヘッド', 0, 0),
];

/** The face with hairstyle `i`. */
export function withHairSet(face: Face, i: number): Face {
  const { front, back } = HAIR_SETS[whole('hair set', i, HAIR_SETS.length)];
  return { ...face, front, back };
}

/** The hairstyle a face is wearing, or `-1`. */
export function hairSetOf(face: Face): number {
  const { front, back } = wornFace(face);
  return HAIR_SETS.findIndex((s) => s.front === front && s.back === back);
}

/** The face after picking hairstyle `i`. Returns the same object if it is already worn. */
export function pickHairSet(face: Face, i: number): Face {
  return hairSetOf(face) === i ? face : withHairSet(face, i);
}
