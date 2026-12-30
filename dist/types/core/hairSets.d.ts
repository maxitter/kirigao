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
import { type Face } from './code.ts';
/** A ready-made hairstyle: bangs and back hair. */
export interface HairSet {
    name: string;
    front: number;
    back: number;
}
/** The ready-made hairstyles. */
export declare const HAIR_SETS: readonly HairSet[];
/** The face with hairstyle `i`. */
export declare function withHairSet(face: Face, i: number): Face;
/** The hairstyle a face is wearing, or `-1`. */
export declare function hairSetOf(face: Face): number;
/** The face after picking hairstyle `i`. Returns the same object if it is already worn. */
export declare function pickHairSet(face: Face, i: number): Face;
