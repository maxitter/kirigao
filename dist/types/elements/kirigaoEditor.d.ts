/**
 * 役割: <kirigao-editor> … 似顔絵を作る画面。
 *   ここにあるのは、公開する属性・メソッドと、選んだ物を決めて知らせる流れ。中の仕事は editor*.ts … 画面 editorScreen / for の似顔絵 editorLink / フォームの値 editorForm / おまかせの間 editorRoll / 押す手ざわり editorPress
 * 入出力:
 *   属性: code / colors（JSON）/ lang（en | ja。省くとページの lang → ブラウザの言語）/ grain（舞台の顔に貼る紙の質感の画像の URL）/ theme（light | dark | auto）
 *     for（同じページの <kirigao-face> の id。その顔から始まり、作った顔がそのまま入る）/ name・disabled（フォームの部品として。name に符号、「name-colors」に好きな色の JSON が入る）
 *     for の似顔絵とは、両方向でそろう: ここで選ぶと似顔絵が替わり、似顔絵の code・colors を書きかえるとここも替わる。似顔絵が後から置かれても、置き直されてもつながる
 *     つながったときに どちらの顔を使うか: ここに code があるか、もう選んだ後なら、ここの顔。そうでなければ似顔絵の顔（色も同じ決まり）
 *   プロパティ: code・face・colors（読み書き。書いたときは履歴が空になり、イベントは出ない。いま見せている物と同じなら何もしない。途中の物があれば、先に決めて change を出す）/ canUndo・canRedo
 *   メソッド: random()・undo()・redo()・reset()（最初の顔へ。戻せる）・toSVG(options?)・toBlob({ size, type, ...options })（呼んだ時点の顔。質感は、省くと属性 grain の物。'' で付けない）
 *   イベント: change（決まるたびに1回）・input（つまみ・色を動かしている途中）。detail は { code, face, colors }
 *     random() は、顔はすぐ決まり、舞台でぱらぱら替わり終えたときに change が出る（途中で別の操作をしたら、その前に出る。フォームの「もどす」だけは、途中の物を捨てて出さない）
 *   フォームの「もどす」: 属性 code・colors の物へ（無ければ、つないだ似顔絵がはじめに持っていた物か、標準の顔）
 *   キー: Ctrl / ⌘ + Z で戻す・Shift を足すとやり直す（この部品の中にフォーカスがあるとき）
 */
import { type Face, type FaceColors, type FaceSvgOptions } from '../index.ts';
import { Base } from './base.ts';
/** What `change` and `input` events carry in `detail`. */
export interface EditorDetail {
    code: string;
    face: Face;
    colors: Partial<FaceColors>;
}
export interface KirigaoEditorEventMap extends Omit<HTMLElementEventMap, 'change' | 'input'> {
    change: CustomEvent<EditorDetail>;
    input: CustomEvent<EditorDetail>;
}
/** e.detail に型を付ける */
export interface KirigaoEditor {
    addEventListener<K extends keyof KirigaoEditorEventMap>(type: K, listener: (this: KirigaoEditor, e: KirigaoEditorEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
    addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
    removeEventListener<K extends keyof KirigaoEditorEventMap>(type: K, listener: (this: KirigaoEditor, e: KirigaoEditorEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}
/** The `<kirigao-editor>` element: the ready-made screen for making a face. */
export declare class KirigaoEditor extends Base {
    #private;
    static observedAttributes: string[];
    static formAssociated: boolean;
    /** The code of the face. Setting it clears the history and fires no event. */
    get code(): string;
    set code(v: string);
    /** The face. Accepts a code or a few parts as well. */
    get face(): Face;
    set face(v: Partial<Face> | string);
    /** Custom colors. Colors that are not valid are ignored with a warning. */
    get colors(): Partial<FaceColors>;
    set colors(v: Partial<FaceColors> | string | null | undefined);
    get name(): string;
    set name(v: string);
    get disabled(): boolean;
    set disabled(on: boolean);
    /** The form this editor belongs to. */
    get form(): HTMLFormElement | null;
    /** Whether there is something to undo. */
    get canUndo(): boolean;
    /** Whether there is something to redo. */
    get canRedo(): boolean;
    /** Shuffles to a random face. `change` fires when the shuffle ends. */
    random(): void;
    /** Goes back one choice and fires `change`. */
    undo(): void;
    /** Repeats a choice that was undone and fires `change`. */
    redo(): void;
    /** Back to the first face. It can be undone. */
    reset(): void;
    /** The face as an SVG string, with the custom colors. */
    toSVG(options?: FaceSvgOptions): string;
    /** The face as an image file. `type` is `image/png`, `image/jpeg`, `image/webp` or `image/svg+xml`; `size` is the width in px (default 1024). */
    toBlob({ type, size, ...options }?: FaceSvgOptions & {
        type?: string;
    }): Promise<Blob>;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, _: string | null, v: string | null): void;
    formDisabledCallback(off: boolean): void;
    formResetCallback(): void;
    formStateRestoreCallback(state: unknown): void;
}
