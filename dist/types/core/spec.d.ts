/**
 * 役割: エディタの並び（純粋なデータ）。カテゴリ（かみ・かお・め…）ごとに、選ぶパーツ・色・微調整を定義する。画面はこれを読んで並べるだけ。
 * 入出力:
 *   CATEGORIES: Category[] … 並び順のとおりに出す
 *     key / label（読み上げる名前。画面には絵だけ出す）/ icon（絵の名前）/ focus: [cx, cy, zoom]（舞台の似顔絵で大きく写す所。100×100 の枠の中心と倍率）
 *     pages: Page[] … 横にめくるページ（1ページ = タイルの一覧か髪型の一覧か微調整）
 *       { kind: 'tiles', title, part, names, view } … part の種類をタイルで並べる。view はタイルに写す範囲（viewBox）
 *       { kind: 'sets', title, names, view, hide } … 髪型（前髪とうしろ髪の組。hairSets.ts の HAIR_SETS）をまるごとタイルで並べる。番号は HAIR_SETS の番号
 *       { kind: 'adjust', title, rows: [{ part, label, lo, hi }] } … 7段階の目盛り（0〜6。3 が標準）。lo / hi は両端の言葉
 *     colors: Swatch[] … そのカテゴリの下に出す色の列 { part, title, names, colors, when? }（when が false を返す間は出さない）
 *   tileFace(face, page, value)・hairSetTileFace(face, page, i) → タイルに描く顔（tiles のページ・sets のページ）
 *   tileView(page, i) → タイル i に写す範囲（ページの view。そのタイルだけ寄って写す物は page.views[i]。小さいかざりなど）
 *   VIEW_WHOLE … 全体を写す viewBox / VIEW_SMALL … 小さい写真用（顔を大きく）
 *   STAGE・VIEW_STAGE … エディタの舞台に写す範囲（枠より広い。tests/stage.test.mjs が、紙がはしで切れないことを確かめる）
 */
import type { Face, FacePart } from './code.ts';
export declare const VIEW_WHOLE = "0 0 100 100";
/** 48 以下の小さい写真: 顔を大きく写す */
export declare const VIEW_SMALL = "14 5 72 72";
/**
 * 舞台に写す範囲（枠の座標）。左右は、肩から腕へ下りる紙のはし（±12）とその影まで。上は、いちばん高い髪・帽子（-9）まで。
 * 下は肩の紙の下のはし（130）まで: 舞台は枠の下の胸まで見せる
 */
export declare const STAGE: {
    readonly x: -14;
    readonly y: -12;
    readonly w: 128;
    readonly h: 142;
};
export declare const VIEW_STAGE: string;
/** A page of tiles for choosing one kind of a part. */
export interface TilesPage {
    kind: 'tiles';
    title: string;
    part: FacePart;
    names: readonly string[];
    view: string;
    /** そのタイルだけ別の範囲で写す番号 → 範囲（小さいかざりに寄るなど。無ければ view） */
    views?: Readonly<Record<number, string>>;
    /** タイルの絵では外すパーツ（番号 0 にする。選ぶ所が隠れないように。例: 目のタイルではめがねを外す。服は 0 = Tシャツ・口の高さは 0 = いちばん上。目は 0 = てん・間は 0 = いちばんせまい・大きさは 0 = いちばん小さい・高さは 0 = いちばん上にそろえて、目がタイルのふちで半分に切れないようにする） */
    hide?: readonly FacePart[];
}
/** A page of tiles for choosing a whole hairstyle. */
export interface SetsPage {
    kind: 'sets';
    title: string;
    names: readonly string[];
    view: string;
    /** タイルの絵では外すパーツ（番号 0 にする。TilesPage の hide と同じ） */
    hide?: readonly FacePart[];
}
export interface AdjustRow {
    part: FacePart;
    label: string;
    lo: string;
    hi: string;
}
/** A page of sliders, from 0 to 6. */
export interface AdjustPage {
    kind: 'adjust';
    title: string;
    rows: readonly AdjustRow[];
}
export type Page = TilesPage | SetsPage | AdjustPage;
/** A row of colors. Hide it while `when` returns `false`. */
export interface Swatch {
    part: FacePart;
    title: string;
    names: readonly string[];
    colors: readonly string[];
    when?: (face: Face) => boolean;
}
export type CategoryIcon = 'faceHair' | 'faceShape' | 'faceEye' | 'faceBrow' | 'faceNose' | 'faceMouth' | 'faceBeard' | 'faceGlasses' | 'faceHat' | 'faceWear' | 'faceBg';
/** One tab of the editor. */
export interface Category {
    key: string;
    label: string;
    icon: CategoryIcon;
    focus: readonly [number, number, number];
    pages: readonly Page[];
    colors: readonly Swatch[];
}
/** The face to draw on tile `value`: what you would get by picking it. */
export declare function tileFace(face: Face, page: Pick<TilesPage, 'part' | 'hide'>, value: number): Face;
/** The `view` for tile `i`. */
export declare const tileView: (page: Pick<TilesPage, 'view' | 'views'>, i: number) => string;
/** The face to draw on hairstyle tile `i`. */
export declare function hairSetTileFace(face: Face, page: Pick<SetsPage, 'hide'>, i: number): Face;
/** The tabs of the editor, in order. Labels are in Japanese; pass them through `tr`. */
export declare const CATEGORIES: readonly Category[];
/** The background color of a face. */
export declare const bgColor: (face: Face) => "#324467" | "#48668B" | "#74363A" | "#76824F" | "#8EA7BC" | "#8FA892" | "#A2AC76" | "#A79EB6" | "#A8A59D" | "#AD5E45" | "#BF9439" | "#D0A6A2" | "#D2A56F" | "#D3BD74" | "#DCCFB5" | "#DDB59E";
