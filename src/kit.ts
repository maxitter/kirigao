/**
 * Building blocks for making your own editor. `<kirigao-editor>` is made with the same ones. See docs/ARCHITECTURE.md.
 *
 * 選ぶ画面を自作するための道具（kirigao/kit）。顔を出すだけなら要らないので、入口（index.ts）と分けてある。
 */
import { freeze } from './core/freeze.ts';
import { HAIR_SETS } from './core/hairSets.ts';
import { BGS, CLOTH, FRAMES, HAIRS, SKINS } from './core/palette.ts';
import { CATEGORIES } from './core/spec.ts';

export { HAIR_SETS, hairSetOf, pickHairSet, withHairSet } from './core/hairSets.ts';
export { BGS, CLOTH, FRAMES, HAIRS, INK, isLight, SKINS } from './core/palette.ts';
export { markOf, pickFace, shownOf, wornFace } from './core/pairs.ts';
export { CATEGORIES, hairSetTileFace, tileFace, tileView } from './core/spec.ts';
export type { AdjustPage, AdjustRow, Category, Page, SetsPage, Swatch, TilesPage } from './core/spec.ts';
export { tr } from './i18n.ts';

[HAIR_SETS, BGS, CLOTH, FRAMES, HAIRS, SKINS, CATEGORIES].forEach(freeze);
