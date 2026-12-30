import type { Look } from './history.ts';
/** フォームに渡す値 */
export declare function fillForm(form: ElementInternals, name: string | null, { face, colors }: Look): void;
export declare function readState(state: unknown): Look | undefined;
/** フォームの「もどす」で戻る物（標準の入力欄の defaultValue にあたる）。属性が先、無ければはじめの物 */
export declare const initialLook: (code: string | null, colors: string | null, base: Look) => Look;
