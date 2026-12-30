import { KirigaoEditor as Editor } from './elements/kirigaoEditor.ts';
import { KirigaoFace as FaceElement } from './elements/kirigaoFace.ts';
export type { EditorDetail } from './elements/kirigaoEditor.ts';
export declare const KirigaoFace: typeof FaceElement;
export type KirigaoFace = FaceElement;
export declare const KirigaoEditor: typeof Editor;
export type KirigaoEditor = Editor;
declare global {
    interface HTMLElementTagNameMap {
        'kirigao-face': KirigaoFace;
        'kirigao-editor': KirigaoEditor;
    }
}
