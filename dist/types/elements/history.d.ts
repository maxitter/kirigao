/**
 * 役割: 作っている途中の顔と、その履歴（戻す・やり直す）。画面を持たない小さな置き場（Node でも動く）。
 *   決定1回＝履歴1件（最大 50）。つまみ・色を動かしている間は preview で見た目だけ替え、settle で1件にまとめる。
 * 入出力: createHistory(initial, max?) → History
 *   now: 決まっている物 / shown: 見せる物（途中を含む）/ canUndo・canRedo
 *   commit(next) … 決める。同じ物なら何もしない（false）/ preview(next) … 見た目だけ。変わったら true
 *   settle() … 途中の物を決める。元と同じなら履歴は増えない（false）/ undo()・redo() … 動いたら true
 *   replace(look) … 外から入れ替える（履歴は空になる）。いま見せている物（途中を含む）と同じなら何もしない（false）
 *   sameLook(a, b) … 見た目が同じか
 */
import { type Face } from '../core/code.ts';
import { type FaceColors } from '../core/palette.ts';
export interface Look {
    readonly face: Face;
    readonly colors: Readonly<Partial<FaceColors>>;
}
export declare const sameLook: (a: Look, b: Look) => boolean;
export interface History {
    readonly now: Look;
    readonly shown: Look;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    commit(next: Look): boolean;
    preview(next: Look): boolean;
    settle(): boolean;
    undo(): boolean;
    redo(): boolean;
    replace(look: Look): boolean;
}
export declare function createHistory(initial: Look, max?: number): History;
