/**
 * 役割: 部品の土台。Node で読み込んでも落ちない HTMLElement・二重に登録しない define・部品どうしで使い回す CSS・色の指定の読み取り。
 * 入出力: readFace(v) → 顔（読めない物は null と console.warn）/ Base（class）/ define(name, cls) / useSheet(root, css) / readColors(v) → 読めた色だけの FaceColors（読めない物は console.warn）
 */
import { type Face } from '../core/code.ts';
import { type FaceColors } from '../core/palette.ts';
export declare const Base: typeof HTMLElement;
/** 登録して、使われる class を返す（二重に読み込んだときは、先に登録された方） */
export declare function define<T extends CustomElementConstructor>(name: string, cls: T): T;
export declare function useSheet(root: ShadowRoot, css: string): void;
/** 顔として読めなければ null（例外にせず、console.warn） */
export declare function readFace(v: unknown): Face | null;
export declare function readColors(v: unknown): Partial<FaceColors>;
/** 部品として動き出す前に代入されていたプロパティを、受け取り直す */
export declare function takeEarly(el: HTMLElement, names: readonly string[]): void;
