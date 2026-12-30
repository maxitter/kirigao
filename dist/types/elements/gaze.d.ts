/**
 * 役割: 顔の向き。紙の層を、奥行きの分だけずらして、カーソルの方を見ているように見せる（手前の紙ほど大きく動き、うしろ髪は逆へ動く）。
 *   触る画面・カーソルが止まっている間は、見る先がゆっくり流れる。顔が何人いても、見張りとコマは1つを使い回す
 * 入出力: new Gaze(box, view) … box は顔の枠、view は中の FaceView（layers つきで描いてあること）
 *   start() / stop() … 見始める・正面へ戻してやめる / turn() … 描き直した後に、いまの向きへずらす
 *   動きを減らす設定・画面の外・裏のタブでは休む
 *   depth(層の名前) … その紙の奥行き（テストでも使う）
 */
import type { FaceView } from './faceView.ts';
export declare const depth: (layer: string) => number;
export declare class Gaze {
    box: HTMLElement;
    view: FaceView;
    on: boolean;
    near: boolean;
    /** 最後に動かした時刻 */
    at: number;
    x: number;
    y: number;
    tx: number;
    ty: number;
    sight: (is: boolean) => void;
    constructor(box: HTMLElement, view: FaceView);
    start(): void;
    stop(): void;
    front(): void;
    aim(): void;
    ease(now: number): void;
    turn(): void;
}
