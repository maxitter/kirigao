/**
 * 役割: タイルの絵（SVG の文字列）を作り、使い回す。
 * 入出力:
 *   type Picks = TilesPage | SetsPage
 *   listOf(page, face) → 並べる番号（同じ絵になる物は除く）/ markAt(page, look) → 印を付ける番号（無ければ -1）
 *   pickAt(page, look, i) → 番号 i を押したあとの物（いまの絵と同じ番号なら、同じ物を返す）
 *   tileKey(page, look, i) → 絵の見分け（同じなら描き直さなくてよい）/ tileSvg(page, look, i) → 絵 / warmTile(page, look, i) … 先に作っておく（作ったら true）
 *   切り抜きの名前は、作るたびに違う（faceSvg の決まり）。見分けにページと番号を含めるので、同じ文字列が画面に2つ並ぶことはない
 */
import { countOf, faceId } from '../core/code.ts';
import { pickHairSet, hairSetOf } from '../core/hairSets.ts';
import { markOf, pickFace, shownOf } from '../core/pairs.ts';
import { COLOR_KEYS, type FaceColors } from '../core/palette.ts';
import { hairSetTileFace, tileFace, tileView, type SetsPage, type TilesPage } from '../core/spec.ts';
import { faceSvg } from '../index.ts';
import type { Look } from './history.ts';

export type Picks = TilesPage | SetsPage;

const MAX = 480;
const made = new Map<string, string>();

export const listOf = (page: Picks, look: Look): number[] => (page.kind === 'sets' ? page.names.map((_, i) => i) : shownOf(look.face, page.part, countOf(page.part)));

export function markAt(page: Picks, { face, colors }: Look): number {
  if (page.kind === 'sets') return hairSetOf(face);
  return page.part === 'bg' && colors.background ? -1 : markOf(face, page.part);
}

const plainBg = ({ background: _, ...rest }: Partial<FaceColors>): Partial<FaceColors> => rest;

export function pickAt(page: Picks, look: Look, i: number): Look {
  if (i === markAt(page, look)) return look;
  if (page.kind === 'sets') return { ...look, face: pickHairSet(look.face, i) };
  return { face: pickFace(look.face, page.part, i), colors: page.part === 'bg' ? plainBg(look.colors) : look.colors };
}

const drawn = (page: Picks, { face, colors }: Look, i: number) => ({
  face: page.kind === 'sets' ? hairSetTileFace(face, page, i) : tileFace(face, page, i),
  colors: page.kind === 'tiles' && page.part === 'bg' ? plainBg(colors) : (colors as Partial<FaceColors>),
});

export function tileKey(page: Picks, look: Look, i: number): string {
  const { face, colors } = drawn(page, look, i);
  return `${page.kind === 'sets' ? 'sets' : page.part}.${i}.${faceId(face)}.${COLOR_KEYS.map((k) => colors[k] ?? '').join()}`;
}

export function tileSvg(page: Picks, look: Look, i: number, key = tileKey(page, look, i)): string {
  let svg = made.get(key);
  if (svg === undefined) {
    const { face, colors } = drawn(page, look, i);
    svg = faceSvg(face, { size: 100, view: page.kind === 'sets' ? page.view : tileView(page, i), colors, fluid: true });
  } else made.delete(key);
  made.set(key, svg);
  if (made.size > MAX) made.delete(made.keys().next().value!);
  return svg;
}

/** 先に作っておく。作ったら true、もうあったら false */
export function warmTile(page: Picks, look: Look, i: number): boolean {
  const key = tileKey(page, look, i);
  if (made.has(key)) return false;
  tileSvg(page, look, i, key);
  return true;
}
