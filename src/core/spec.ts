/**
 * 役割: エディタの並び（純粋なデータ）。カテゴリ（かみ・かお・め…）ごとに、選ぶパーツ・色・微調整を定義する。画面はこれを読んで並べるだけ。
 * 入出力:
 *   CATEGORIES: Category[] … 並び順のとおりに出す
 *     key / label（読み上げる名前。画面には絵だけ出す）/ icon（絵の名前）/ focus: [cx, cy, zoom]（舞台の似顔絵で大きく写す所。100×100 の枠の中心と倍率）
 *     pages: Page[] … 横にめくるページ（1ページ = タイルの一覧か髪型の一覧か微調整）
 *       { kind: 'tiles', title, part, names, view } … part の種類をタイルで並べる。view はタイルに写す範囲（viewBox）
 *       { kind: 'sets', title, names, view, hide } … 髪型（前髪とうしろ髪の組。hairSets.ts の HAIR_SETS）をまるごとタイルで並べる。番号は HAIR_SETS の番号
 *       { kind: 'adjust', title, rows: [{ part, label, lo, hi }] } … 7段階の目盛り（0〜6。3 が標準）。lo / hi は両端の言葉
 *     colors: Swatch[] … そのカテゴリの下に出す色の列 { part, title, names, colors, when? }（when が false を返す間は出さない）
 *   tileFace(face, page, value)・hairSetTileFace(face, page, i) → タイルに描く顔（tiles のページ・sets のページ）
 *   tileView(page, i) → タイル i に写す範囲（ページの view。そのタイルだけ寄って写す物は page.views[i]。小さいかざりなど）
 *   VIEW_WHOLE … 全体を写す viewBox / VIEW_SMALL … 小さい写真用（顔を大きく）
 *   STAGE・VIEW_STAGE … エディタの舞台に写す範囲（枠より広い。tests/stage.test.mjs が、紙がはしで切れないことを確かめる）
 */
import type { Face, FacePart } from './code.ts';
import { HAIR_SETS, withHairSet } from './hairSets.ts';
import { BASE_NAMES } from './names.ts';
import { pickFace } from './pairs.ts';
import { BG_NAMES, BGS, CLOTH, CLOTH_NAMES, FRAME_NAMES, FRAMES, HAIR_NAMES, HAIRS, SKIN_NAMES, SKINS } from './palette.ts';

export const VIEW_WHOLE = '0 0 100 100';
/** 48 以下の小さい写真: 顔を大きく写す */
export const VIEW_SMALL = '14 5 72 72';
/**
 * 舞台に写す範囲（枠の座標）。左右は、肩から腕へ下りる紙のはし（±12）とその影まで。上は、いちばん高い髪・帽子（-9）まで。
 * 下は肩の紙の下のはし（130）まで: 舞台は枠の下の胸まで見せる
 */
export const STAGE = { x: -14, y: -12, w: 128, h: 142 } as const;
export const VIEW_STAGE = `${STAGE.x} ${STAGE.y} ${STAGE.w} ${STAGE.h}`;

/** A page of tiles for choosing one kind of a part. */
export interface TilesPage {
  kind: 'tiles';
  title: string;
  part: FacePart;
  names: readonly string[];
  view: string;
  /** そのタイルだけ別の範囲で写す番号 → 範囲（小さいかざりに寄るなど。無ければ view） */
  views?: Readonly<Record<number, string>>;
  /** タイルの絵では外すパーツ（番号 0 にする。選ぶ所が隠れないように。例: 目のタイルではめがねを外す。服は 0 = Tシャツ・口の高さは 0 = いちばん上。目は 0 = てん・間は 0 = いちばんせまい・大きさは 0 = いちばん小さい・高さは 0 = いちばん上にそろえて、目がタイルのふちで半分に切れないようにする） */
  hide?: readonly FacePart[];
}
/** A page of tiles for choosing a whole hairstyle. */
export interface SetsPage {
  kind: 'sets';
  title: string;
  names: readonly string[];
  view: string;
  /** タイルの絵では外すパーツ（番号 0 にする。TilesPage の hide と同じ） */
  hide?: readonly FacePart[];
}
export interface AdjustRow {
  part: FacePart;
  label: string;
  lo: string;
  hi: string;
}
/** A page of sliders, from 0 to 6. */
export interface AdjustPage {
  kind: 'adjust';
  title: string;
  rows: readonly AdjustRow[];
}
export type Page = TilesPage | SetsPage | AdjustPage;

/** A row of colors. Hide it while `when` returns `false`. */
export interface Swatch {
  part: FacePart;
  title: string;
  names: readonly string[];
  colors: readonly string[];
  when?: (face: Face) => boolean;
}

export type CategoryIcon = 'faceHair' | 'faceShape' | 'faceEye' | 'faceBrow' | 'faceNose' | 'faceMouth' | 'faceBeard' | 'faceGlasses' | 'faceHat' | 'faceWear' | 'faceBg';

/** One tab of the editor. */
export interface Category {
  key: string;
  label: string;
  icon: CategoryIcon;
  focus: readonly [number, number, number];
  pages: readonly Page[];
  colors: readonly Swatch[];
}

const tiles = (title: string, part: FacePart, view: string, hide?: readonly FacePart[]): TilesPage => ({ kind: 'tiles', title, part, names: BASE_NAMES[part] ?? [], view, hide });

/** The face to draw on tile `value`: what you would get by picking it. */
export function tileFace(face: Face, page: Pick<TilesPage, 'part' | 'hide'>, value: number): Face {
  const next = { ...pickFace(face, page.part, value) };
  for (const part of page.hide ?? []) next[part] = 0;
  return next;
}

/** The `view` for tile `i`. */
export const tileView = (page: Pick<TilesPage, 'view' | 'views'>, i: number): string => page.views?.[i] ?? page.view;

/** The face to draw on hairstyle tile `i`. */
export function hairSetTileFace(face: Face, page: Pick<SetsPage, 'hide'>, i: number): Face {
  const next = { ...withHairSet(face, i) };
  for (const part of page.hide ?? []) next[part] = 0;
  return next;
}

const HAIR_COLOR: Swatch = { part: 'hairColor', title: '髪の色', names: HAIR_NAMES, colors: HAIRS };
const FACE_FOCUS = [50, 52, 1.24] as const;
/** 顔の中に寄るページで外す物: 髪と身につける物 / 顔に付ける印 */
const WORN = ['back', 'front', 'hat', 'glasses', 'beard', 'earring', 'wear'] as const satisfies readonly FacePart[];
const MARKS = ['cheek', 'mole', 'line'] as const satisfies readonly FacePart[];

/** The tabs of the editor, in order. Labels are in Japanese; pass them through `tr`. */
export const CATEGORIES: readonly Category[] = [
  {
    key: 'hair',
    label: 'かみ',
    icon: 'faceHair',
    focus: [50, 45, 0.8],
    pages: [
      { kind: 'sets', title: 'セット', names: HAIR_SETS.map((s) => s.name), view: '-4.6 -13.9 109.2 109.2', hide: ['hat', 'beard', 'wear'] },
      tiles('まえがみ', 'front', '5 -10.5 90 90', ['hat', 'glasses', 'beard', 'wear']),
      tiles('うしろがみ', 'back', '-4.6 -13.9 109.2 109.2', ['hat', 'beard', 'wear', 'earring']),
    ],
    colors: [HAIR_COLOR],
  },
  {
    key: 'face',
    label: 'かお',
    icon: 'faceShape',
    focus: [50, 52, 1.16],
    pages: [
      tiles('りんかく', 'shape', '15 13 70 70', [...WORN, ...MARKS]),
      tiles('みみ', 'ear', '65.4 43.7 18 18', [...WORN, ...MARKS, 'eye', 'eyeSize', 'eyeGap']),
      tiles('ほっぺ', 'cheek', '29.8 36 40.4 40.4', [...WORN, 'mole', 'line', 'brow', 'eye', 'nose', 'mouth', 'shape']),
      tiles('ほくろ', 'mole', '29.8 36 40.4 40.4', [...WORN, 'cheek', 'line', 'brow', 'eye', 'nose', 'mouth', 'shape']),
      { ...tiles('しわ', 'line', '29.8 36 40.4 40.4', [...WORN, 'cheek', 'mole', 'brow', 'eye', 'eyeY', 'eyeGap', 'nose', 'mouth', 'shape']), views: { 3: '29.8 13.3 40.4 40.4' } },
    ],
    colors: [{ part: 'skin', title: '肌の色', names: SKIN_NAMES, colors: SKINS }],
  },
  {
    key: 'eye',
    label: 'め',
    icon: 'faceEye',
    focus: [50, 50, 1.26],
    pages: [
      tiles('かたち', 'eye', '34.1 28.8 31.8 31.8', [...WORN, ...MARKS, 'eyeGap', 'eyeY', 'nose', 'mouth']),
      {
        kind: 'adjust',
        title: 'ちょうせい',
        rows: [
          { part: 'eyeY', label: 'たかさ', lo: 'うえ', hi: 'した' },
          { part: 'eyeGap', label: 'あいだ', lo: 'せまく', hi: 'ひろく' },
          { part: 'eyeSize', label: 'おおきさ', lo: 'ちいさく', hi: 'おおきく' },
          { part: 'eyeTilt', label: 'かたむき', lo: 'たれ目', hi: 'つり目' },
        ],
      },
    ],
    colors: [],
  },
  {
    key: 'brow',
    label: 'まゆ',
    icon: 'faceBrow',
    focus: [50, 48, 1.26],
    pages: [
      tiles('かたち', 'brow', '33 26 34 34', [...WORN, ...MARKS, 'eyeGap', 'nose', 'mouth']),
      {
        kind: 'adjust',
        title: 'ちょうせい',
        rows: [
          { part: 'browY', label: 'たかさ', lo: 'うえ', hi: 'した' },
          { part: 'browTilt', label: 'かたむき', lo: 'さがり', hi: 'あがり' },
        ],
      },
    ],
    colors: [],
  },
  {
    key: 'nose',
    label: 'はな',
    icon: 'faceNose',
    focus: [50, 53, 1.26],
    pages: [
      tiles('かたち', 'nose', '43 46.7 14 14', [...WORN, ...MARKS, 'eye', 'eyeSize', 'eyeY', 'noseY', 'mouth']),
      {
        kind: 'adjust',
        title: 'ちょうせい',
        rows: [
          { part: 'noseY', label: 'たかさ', lo: 'うえ', hi: 'した' },
          { part: 'noseSize', label: 'おおきさ', lo: 'ちいさく', hi: 'おおきく' },
        ],
      },
    ],
    colors: [],
  },
  {
    key: 'mouth',
    label: 'くち',
    icon: 'faceMouth',
    focus: [50, 55, 1.26],
    pages: [
      tiles('かたち', 'mouth', '40.5 51.4 19 19', [...WORN, ...MARKS, 'eye', 'eyeSize', 'eyeY', 'nose', 'mouthY']),
      {
        kind: 'adjust',
        title: 'ちょうせい',
        rows: [
          { part: 'mouthY', label: 'たかさ', lo: 'うえ', hi: 'した' },
          { part: 'mouthSize', label: 'おおきさ', lo: 'ちいさく', hi: 'おおきく' },
        ],
      },
    ],
    colors: [],
  },
  {
    key: 'beard',
    label: 'ひげ',
    icon: 'faceBeard',
    focus: [50, 56, 1.26],
    pages: [tiles('ひげ', 'beard', '21.5 35.6 57 57', ['back', 'front', 'hat', 'glasses', 'earring', 'wear', ...MARKS, 'brow', 'eye', 'nose', 'mouth', 'shape', 'ear'])],
    colors: [{ ...HAIR_COLOR, title: 'ひげと髪の色', when: (f) => f.beard > 0 }],
  },
  {
    key: 'glasses',
    label: 'めがね',
    icon: 'faceGlasses',
    focus: FACE_FOCUS,
    pages: [tiles('めがね', 'glasses', '21.4 21 57.2 57.2', ['back', 'front', 'hat', 'beard', 'earring', 'wear', ...MARKS, 'brow', 'eye', 'nose', 'mouth', 'shape', 'ear'])],
    colors: [{ part: 'glassesColor', title: 'めがねの色', names: FRAME_NAMES, colors: FRAMES, when: (f) => f.glasses > 0 }],
  },
  {
    key: 'hat',
    label: 'こもの',
    icon: 'faceHat',
    focus: [50, 50, 0.86],
    pages: [{ ...tiles('ぼうし・かざり', 'hat', '0 -9 100 100', ['beard', 'glasses', 'earring', 'wear', 'brow', 'line']), views: { 8: '44 -4.2 44 44', 9: '44 -4.2 44 44', 10: '12 -4.2 44 44' } }, tiles('みみかざり', 'earring', '65.5 45.8 17.6 17.6', ['back', 'front', 'hat', 'glasses', 'beard', 'wear', ...MARKS, 'eye', 'eyeSize', 'ear', 'shape'])],
    colors: [{ part: 'hatColor', title: 'ぼうし・かざりの色', names: CLOTH_NAMES, colors: CLOTH, when: (f) => f.hat > 0 }],
  },
  {
    key: 'wear',
    label: 'ふく',
    icon: 'faceWear',
    focus: [50, 66, 1.05],
    pages: [tiles('ふく', 'wear', '17.2 64.2 65.6 65.6', ['back', 'front', 'hat', 'glasses', 'beard', 'earring', ...MARKS, 'ear', 'nose', 'mouth', 'mouthY', 'mouthSize'])],
    colors: [{ part: 'wearColor', title: '服の色', names: CLOTH_NAMES, colors: CLOTH }],
  },
  {
    key: 'bg',
    label: 'はいけい',
    icon: 'faceBg',
    focus: [50, 50, 0.9],
    pages: [{ kind: 'tiles', title: 'はいけい', part: 'bg', names: BG_NAMES, view: VIEW_WHOLE }],
    colors: [],
  },
];

/** The background color of a face. */
export const bgColor = (face: Face) => BGS[face.bg];
