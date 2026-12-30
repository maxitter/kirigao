/**
 * 役割: かぶり物の下の前髪の組み立て（純粋な計算）。「しまう」「借りる」「おさえる」と決まった組（pattern/worn.ts）の、前髪の層の図形を作る。
 *   決まり B: 前髪をしまった組で、かぶり物の下・耳の前に見える髪は、前髪の種類によらず次のどれかと同じ絵（前髪ごとにちがう切れはしを残さない）。
 *     lock … ふつうの髪: 耳の前へまっすぐ下りるもみあげ（オールバック・ベリーショートなど、おでこを出す髪と同じもみあげ。横をおろしたうしろ髪とは、同じつなぎの紙でつなぐ）
 *     curl … 巻いた髪: 小さい巻きがつながって耳の前へ下がる1つのかたまり（CURL_SIDE）。くるくるの前髪でも、まっすぐなうしろ髪が顔の横に下りている時は lock
 *     crop … 頭に沿う短い髪（坊主・ツーブロック・ソフトモヒカン）: 頭に貼った髪の面だけ（形とかぶり物の大きさは坊主と同じ。色はその髪の横の色 ＝ 帽子をかぶっても髪の濃さ・長さが変わらない）
 *   はちまき（帯の上に髪が見えている）の「しまう」は、帯のまん中で分ける: 上はその前髪の毛束（毛束の間・分け目の小さな肌は髪でうめる）・下は lock / curl のもみあげだけ。おでこを出す髪（brow）は、帯の上のおでこの肌をうめない。うめる時は、毛束の根もとを帯の中まで下ろす（髪の中に生えぎわの弧・額の毛の線を残さない）
 *   相手の番号は見ない: 前髪・うしろ髪・かぶり物の性質は、札（pattern/wornData.ts の hair・WORN_BACKS・HAT_SITS、pattern/sideData.ts の thin）で受け取る
 * 入出力: hiddenAs(front, back) → 'lock' | 'curl' | 'crop'（どのもみあげにするか）
 *   underHat(face, tuck, c, layer, flow, low?, cradle?) → Under | undefined（作り直す物が無い組は undefined＝draw.ts は今までどおり描く）
 *     face … 描く顔（pairs.ts の wornFace のあと）/ tuck … おさめ方（hatFringe.ts の Tuck） / c・layer … 髪の色・毛束の明るい色
 *     flow(kind) … その前髪の毛束の紙（hairFlow.ts の frontFlow。横をおろしたうしろ髪とのつなぎ・厚みは draw.ts が決めて渡す）
 *     low … ツーブロックの上の髪を低い形で描く（hairFront.ts の low。draw.ts が決めて渡す）
 *     cradle … 頭の上の玉の左右へ立つ毛を分ける並び（pattern/topStand.ts の rowFor。はちまき・王冠の上にも、玉の手前に毛先を立てない。0 = いつもの並び）
 *   Under: kind … 描く前髪の番号（輪郭・刈った面・帽子の大きさはこれで決まる）/ front … 前髪の土台の層 / on … 土台の毛束の層 / free … 毛先の層
 *     shaved … 刈った面だけ別の前髪の物にする番号 / tone … 刈った面の色だけこの前髪の物にする番号 / masks … 毛束・毛先の層の切り抜く形（髪の座標）。無い層はいつもの切り抜き。土台（front）は切り抜かずに、図形の点を線で止める（trim。いちばん上の高さ・点検が土台の形をそのまま読む）
 */
import { type Shape } from './geom.ts';
import type { Face } from './code.ts';
import type { Tuck } from './hatFringe.ts';
export interface Under {
    kind: number;
    front?: Shape[];
    on?: Shape[];
    free?: Shape[];
    shaved?: number;
    tone?: number;
    masks?: Partial<Record<'hairFrontFlow' | 'hairFrontFree', Shape>>;
}
type Flow = {
    on: Shape[];
    free: Shape[];
    hold: Shape[];
    deep?: Shape[];
};
export type Hidden = 'lock' | 'curl' | 'crop';
export declare function hiddenAs(kind: number, back: number): Hidden;
/** もみあげの巻き毛: 左右・ぜんぶの巻きを1枚の紙に（1つのかたまりに見せる）。その上に巻きの筋を1本の線で。o: 1 = 下敷き・毛先を収める形に入れない印（見た目は不透明のまま）。from … まん中がこの高さより下の巻きだけ（はちまきの下。帯のはしの外へ出さない） */
export declare const curlSides: (c: string, layer: string, from?: number) => Shape[];
export declare function underHat(face: Pick<Face, 'front' | 'hat' | 'back'>, tuck: Tuck | undefined, c: string, layer: string, flow: (kind: number) => Flow, low?: boolean, cradle?: number): Under | undefined;
export {};
