import { type Sheet, type Spine, type Tone } from './sheet.ts';
/** 前髪の毛束1つ: [先 x, 先 y, 色, その右の切れこみ x, 切れこみ y] */
type Lock = readonly [tipX: number, tipY: number, tone: Tone, dipX: number, dipY: number];
/** 毛束の先まわりの線: 左の切れこみ a → 先 → 右の切れこみ b（無しは弧2本のとがった先） */
type End = (a: readonly [number, number], lock: Lock, b: readonly [number, number], i: number) => string;
/** シースルーの細い束1本: [根もと x, 先 x, 先 y, はば, 曲がり（まん中のふくらみ。＋ は右へ）, 色, 右のすき間の上のはし y] */
type Wisp = readonly [rootX: number, tipX: number, tipY: number, w: number, bow: number, tone: Tone, gapY: number];
/**
 * シースルー: 量の少ない細い束が、額をすかせて下りる（tufts の1つ。先まわりの線だけちがう）。
 *   束は上の6割が同じはば・そこから先へ細くすぼまって、先は小さく丸い。根もとからまっすぐ細る三角（きば）・はばが変わらない帯の丸い先（指・しずく）のどちらにもしない。
 *   1本ずつゆるい弧で同じ側へ流れ、間は狭い・広いがまざる（2本ずつ寄る）。はしの2本は、横の髪の内のふちへなめらかに入って終わる（厚い面を残さない・段を作らない）
 *   すき間の上のはしは、頭の紙のふちより下に置く（こめかみの上では y 30 より下。それより上は、髪と頭の間に背景がのぞく）
 */
export declare function wisps(list: readonly Wisp[], first: readonly [number, number], last: readonly [number, number], temple: Spine): Sheet[];
/**
 * ツイストパーマの巻いた先: way の向き（1 右・-1 左）へ曲がり（長い辺はふくらみ・短い辺はへこむ）、先は丸い（round = 角を落とす長さ）。向きが混ざるので、同じ形の先が並ばない
 */
export declare const curlEnd: (ways: readonly (1 | -1)[], long?: number, short?: number, round?: number) => End;
/**
 * 毛先で下のふちを作る前髪（みじかい・シースルー・ギザギザ・ベリーショート・顔まわり・ツイストパーマ）。毛束は頭のてっぺんから流れてきて、その先がそのまま前髪の下のふちになる。
 *   毛先のうしろに、なめらかな1本の生えぎわの線を続けて見せない（帽子のふちからひもが下がる・くし・のこぎりに見える）。だから:
 *     ・土台（hairFront.ts）の下のふちは、どの切れこみよりも上（この紙の下にかくれる）
 *     ・切れこみの深さ・毛束のはば・先の高さはふぞろい。向きは1つ（先は毛束のまん中より流れる側に寄る）
 *     ・おでこへ影を落とすのは、全部の毛束を合わせた1枚だけ。毛束は1つずつの紙で、その上に重ねる（影は髪の上だけ。境の線は切れこみからてっぺんへ上がる）
 *   横の髪（もみあげ）との重ね順: 横の髪 → 影を落とす1枚 → 横の髪（影なし）をもう 1 度 → 同じ形の影の無い1枚 → 重なる毛束（overSide）。
 *     影の線は髪の上に出ない・横をおろしたうしろ髪のつなぎの紙（横の髪の上に入る）は毛先を切らない
 *   first = いちばん左の切れこみ / temple = こめかみ側のはし（右。外 → 内。左は返す）。はじめの点は横の髪の中
 *   両はしの束は、先がこめかみの横の髪のすぐ手前・さいごの切れこみが横の髪の中（束と横の髪の間に、肌のとがりを残さない）
 *   bow = 毛束のふちのふくらみ [左, 右]（0 = まっすぐ。長さにかける）/ end = 先まわりの線の作り方（無しは弧2本のとがった先）/ wavy = 境の線を左右に波うたせる幅
 */
export declare function tufts(first: readonly [number, number], list: readonly Lock[], { bow, temple, wavy, end }?: {
    bow?: readonly [number, number] | undefined;
    end?: End | undefined;
    temple?: Spine | undefined;
    wavy?: number | undefined;
}): Sheet[];
/** 横の髪（side）の上に毛束（tufts）をのせる。影を落とす紙のすぐ上に、横の髪の影の無い紙（again）をもう 1 度重ねる */
export declare const overSide: (side: Sheet[], [cast, ...locks]: Sheet[], again?: Sheet[]) => Sheet[];
export {};
