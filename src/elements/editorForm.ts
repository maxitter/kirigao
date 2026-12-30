/**
 * 役割: フォームの部品としての、値の出し入れ（name に符号、「name-colors」に好きな色の JSON）。
 * 入出力:
 *   fillForm(form, name, look) … フォームに渡す値と、ブラウザが取っておく控えを入れる（name が無ければ値は無し）
 *   readState(state) → 控えの顔と色（読めなければ undefined）
 *   initialLook(code, colors, base) → 「もどす」で戻る物。属性 code・colors の文字列が先、無ければ base
 */
import { fromCode, toCode } from '../index.ts';
import { readColors } from './base.ts';
import type { Look } from './history.ts';

/** フォームに渡す値 */
export function fillForm(form: ElementInternals, name: string | null, { face, colors }: Look) {
  const code = toCode(face);
  const data = new FormData();
  if (name) data.append(name, code);
  if (name && Object.keys(colors).length) data.append(`${name}-colors`, JSON.stringify(colors));
  form.setFormValue(name ? data : null, JSON.stringify({ code, colors }));
}

export function readState(state: unknown): Look | undefined {
  try {
    const { code, colors } = JSON.parse(String(state));
    const face = fromCode(code);
    if (face) return { face, colors: readColors(colors) };
  } catch {
    // 読めない控えは使わない
  }
}

/** フォームの「もどす」で戻る物（標準の入力欄の defaultValue にあたる）。属性が先、無ければはじめの物 */
export const initialLook = (code: string | null, colors: string | null, base: Look): Look => ({ face: fromCode(code) ?? base.face, colors: colors === null ? base.colors : readColors(colors) });
