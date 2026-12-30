/**
 * Web components. Importing this file defines `<kirigao-face>` and `<kirigao-editor>`. It is safe to load in Node.js, and to load twice.
 *
 * kirigao の画面の部品（Web Components）。読み込むだけで <kirigao-face> と <kirigao-editor> が使えるようになる。
 * Node.js で読み込んでも、二重に読み込んでも、例外にならない。
 */
import { define } from './elements/base.ts';
import { KirigaoEditor as Editor } from './elements/kirigaoEditor.ts';
import { KirigaoFace as FaceElement } from './elements/kirigaoFace.ts';

export type { EditorDetail } from './elements/kirigaoEditor.ts';

export const KirigaoFace = define('kirigao-face', FaceElement);
export type KirigaoFace = FaceElement;
export const KirigaoEditor = define('kirigao-editor', Editor);
export type KirigaoEditor = Editor;

declare global {
  interface HTMLElementTagNameMap {
    'kirigao-face': KirigaoFace;
    'kirigao-editor': KirigaoEditor;
  }
}
