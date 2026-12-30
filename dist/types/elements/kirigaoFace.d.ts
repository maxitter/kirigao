/**
 * 役割: <kirigao-face> … 顔を1つ出す部品。
 * 入出力:
 *   属性: code（34文字の符号。省くと標準の顔）/ view（portrait | closeup | bust | viewBox）/ colors（JSON。例 '{"hair":"#ff5a5f"}'）/ grain（紙の質感の画像の URL）
 *     no-background（背景を敷かない）/ label（読み上げの名前。省くと飾りの絵）
 *     動き: blink（ときどきまばたき）/ look（カーソルの方を見る）/ bounce（顔や色が替わったら弾む）。画面の外・動きを減らす設定では、どれも休む
 *   プロパティ: code・face・colors・look・blink・bounce（書くと同じ名前の属性に入る）/ メソッド: pop() … その場で1回弾む
 *   パーツ: ::part(face) … 枠 / ::part(person) … 枠の中の人
 *   大きさは CSS の width（既定 120px）。縦は写す範囲の縦横比で決まる
 *   読めない code・view は、標準の顔・標準の範囲で描いて console.warn（例外にしない）
 */
import { type Face, type FaceColors } from '../index.ts';
import { Base } from './base.ts';
/** The `<kirigao-face>` element: shows one face. Set its size with CSS `width`. */
export declare class KirigaoFace extends Base {
    #private;
    static observedAttributes: string[];
    /** The face. Accepts a code or a few parts as well; `null` for the default face. */
    get face(): Face;
    set face(v: Partial<Face> | string | null | undefined);
    /** The code of the face. */
    get code(): string;
    set code(v: string);
    /** Custom colors. Colors that are not valid are ignored with a warning. */
    get colors(): Partial<FaceColors>;
    set colors(v: Partial<FaceColors> | string | null | undefined);
    /** Follow the pointer; look around slowly on touch screens. */
    get look(): boolean;
    set look(on: boolean);
    /** Blink now and then. */
    get blink(): boolean;
    set blink(on: boolean);
    /** Bounce when the face or its colors change. */
    get bounce(): boolean;
    set bounce(on: boolean);
    /** Bounces once. */
    pop(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, before: string | null, after: string | null): void;
}
