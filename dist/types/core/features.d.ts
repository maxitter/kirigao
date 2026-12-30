/**
 * 役割: 目・眉・鼻・口の形（純粋なデータ）。どれも原点 (0, 0) を中心に描き、置く場所・大きさ・傾きは draw.ts が決める。
 *   どれも小さな紙片: 目は黒い紙の粒、眉は細い帯、鼻は小さなくさび、口は三日月。線で描く形も「細く切った紙」として扱う。
 *   目と眉は「右側」（+x が顔の外側）を描く。左は左右反転して使う。
 * 入出力: eye(kind) → { r, l? }（l があれば左だけ別の形）/ EYE_CLOSED（まばたき）/ brow(kind, color) / nose(kind, color) / mouth(kind, color)
 *   EYE_NAMES・BROW_NAMES・NOSE_NAMES・MOUTH_NAMES … 種類の名前（読み上げ用。並びは番号と同じ）
 */
import { type Shape } from './geom.ts';
/** 舌の色（口の中の紙。口のいちばん上のふちには出さない。audit.test が確かめる） */
export declare const TONGUE = "#D98576";
export declare const EYE_NAMES: readonly ['てん', '小さなてん', '大きなてん', 'たてなが', 'たてなが きらり', 'にっこり', 'とじた目', 'まつげ', 'まつげ2本', 'ふたえ', 'ねむそう', 'ほほえみ', 'ほそ目', 'たれ目', 'アーモンド', 'きらきら', 'ウインク', 'ぎゅっ', 'アイライン', 'つり目', 'まんまる', 'よこ目', 'つぶら', 'ふせ目'];
export declare const EYE_CLOSED: Shape[];
export declare function eye(kind: number): {
    r: Shape[];
    l?: Shape[];
};
export declare const BROW_NAMES: readonly ['なし', 'ふつう', 'まっすぐ', 'みじかい', 'アーチ', '太い', '細い', 'きりっと', 'こまり', 'とても太い', 'しゅっと', 'まるまゆ', '長い', 'ハの字'];
export declare function brow(kind: number, c: string): Shape[];
export declare const NOSE_NAMES: readonly ['なし', 'ちょこん', 'てんてん', 'かぎ', 'すじ', 'まるい', 'さんかく', 'にっこり', 'すっと', 'よこ向き'];
export declare function nose(kind: number, c: string): Shape[];
export declare const MOUTH_NAMES: readonly ['にこ', 'ちいさくにこ', 'あはは', '歯を見せる', 'まっすぐ', 'ねこ口', 'おどろき', 'にやり', 'への字', 'ぺろり', 'にっこり', 'ブイ', 'むすっ', 'もにょ', 'リップ', '赤リップ', 'ちょん', 'いー', 'さんかく', 'えくぼ'];
export declare function mouth(kind: number, c: string): Shape[];
