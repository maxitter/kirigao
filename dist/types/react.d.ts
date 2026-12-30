/** JSX の型（React 19 以上）。使い方: import type {} from 'kirigao/react' */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';
import type { EditorDetail, KirigaoEditor, KirigaoFace } from './elements.js';
import type { Face, FaceColors } from './index.js';

type Flag = boolean | '';
type Props<T> = DetailedHTMLProps<HTMLAttributes<T>, T>;

export interface KirigaoFaceProps extends Props<KirigaoFace> {
  code?: string;
  face?: Partial<Face> | string;
  view?: string;
  /** サーバー側で描くときは JSON の文字列で渡す */
  colors?: Partial<FaceColors> | string;
  grain?: string;
  label?: string;
  look?: Flag;
  blink?: Flag;
  bounce?: Flag;
  'no-background'?: Flag;
}

export interface KirigaoEditorProps extends Omit<Props<KirigaoEditor>, 'onChange' | 'onInput'> {
  code?: string;
  face?: Partial<Face>;
  /** サーバー側で描くときは JSON の文字列で渡す */
  colors?: Partial<FaceColors> | string;
  for?: string;
  name?: string;
  disabled?: boolean;
  theme?: 'light' | 'dark' | 'auto';
  grain?: string;
  onchange?: (e: CustomEvent<EditorDetail>) => void;
  oninput?: (e: CustomEvent<EditorDetail>) => void;
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'kirigao-face': KirigaoFaceProps;
      'kirigao-editor': KirigaoEditorProps;
    }
  }
}
