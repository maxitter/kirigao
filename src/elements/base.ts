/**
 * 役割: 部品の土台。Node で読み込んでも落ちない HTMLElement・二重に登録しない define・部品どうしで使い回す CSS・色の指定の読み取り。
 * 入出力: readFace(v) → 顔（読めない物は null と console.warn）/ Base（class）/ define(name, cls) / useSheet(root, css) / readColors(v) → 読めた色だけの FaceColors（読めない物は console.warn）
 */
import { faceOf, fillFace, type Face } from '../core/code.ts';
import { COLOR_KEYS, hexColor, type FaceColors } from '../core/palette.ts';

export const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement;

/** 登録して、使われる class を返す（二重に読み込んだときは、先に登録された方） */
export function define<T extends CustomElementConstructor>(name: string, cls: T): T {
  const reg = globalThis.customElements;
  if (!reg) return cls;
  if (!reg.get(name)) reg.define(name, cls);
  return reg.get(name) as T;
}

const sheets = new Map<string, CSSStyleSheet>();
export function useSheet(root: ShadowRoot, css: string) {
  if (!('adoptedStyleSheets' in root)) {
    const style = document.createElement('style');
    style.textContent = css;
    (root as ShadowRoot).append(style);
    return;
  }
  let sheet = sheets.get(css);
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    sheets.set(css, sheet);
  }
  root.adoptedStyleSheets = [sheet];
}

/** 顔として読めなければ null（例外にせず、console.warn） */
export function readFace(v: unknown): Face | null {
  if (typeof v === 'object' && v !== null && !Array.isArray(v)) return fillFace(v);
  const face = faceOf(v);
  if (!face) console.warn(`kirigao: ignored a face that is not valid: ${typeof v === 'string' ? JSON.stringify(v) : v === null ? 'null' : typeof v}`);
  return face;
}

export function readColors(v: unknown): Partial<FaceColors> {
  let some = v;
  if (typeof v === 'string') {
    try {
      some = v.trim() ? JSON.parse(v) : {};
    } catch {
      console.warn(`kirigao: colors is not valid JSON: ${v}`);
      return {};
    }
  }
  const out: Partial<FaceColors> = {};
  if (typeof some !== 'object' || some === null) return out;
  for (const key of COLOR_KEYS) {
    const c = (some as Record<string, unknown>)[key];
    if (c === undefined || c === null) continue;
    try {
      if (typeof c !== 'string') throw new TypeError(typeof c);
      out[key] = hexColor(c);
    } catch {
      console.warn(`kirigao: ignored color ${key}: ${typeof c === 'string' ? JSON.stringify(c) : typeof c}`);
    }
  }
  return out;
}

/** 部品として動き出す前に代入されていたプロパティを、受け取り直す */
export function takeEarly(el: HTMLElement, names: readonly string[]) {
  const bag = el as unknown as Record<string, unknown>;
  for (const name of names) {
    if (!Object.hasOwn(el, name)) continue;
    const v = bag[name];
    delete bag[name];
    bag[name] = v;
  }
}
