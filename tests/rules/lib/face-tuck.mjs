// 役割: パーカーの うしろの布と うしろ髪の組を測る道具。
// 入出力: tuckPlain(前髪, うしろ髪, 輪郭) → 布を しまう前の絵 ／ withBehind(絵, 紙) → うしろの布を差しかえた絵。
import assert from 'node:assert/strict';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { hoodFit } from '../../../src/core/hoodFit.ts';
import { LAYERS } from '../../../src/core/layers.ts';

export const OLD_INK = '#2B2725';

/** しまった布を見る細かさと範囲（輪と うしろの布の まわり） */
export const TUCK_RES = 8;
export const TUCK_BOX = { x: 18, y: 52, span: 64 };
export const CLOTHES_KEYS = ['neck', 'torso', 'wearBehind', 'wearUnder', 'wearOn', 'wear'];

/**
 * しまう 前の パーカーの 絵。しまった あとの 絵からは 何も 借りない: 首・体・服の 層は うしろ髪なしの 顔（hoodFit が いつも 0）から、
 *   ほかの 層は 同じ 髪で パーカーを 着ていない 顔から とって、層の 順に 並べる
 */
export const tuckPlain = (front, back, shape) => {
  assert.equal(hoodFit(5, 0, shape), 0);
  const [dressed, haired] = [faceArt({ ...BASE, front, back: 0, shape, wear: 5 }), faceArt({ ...BASE, front, back, shape, wear: 0 })];
  const groups = [...dressed.groups.filter((g) => CLOTHES_KEYS.includes(g.key)), ...haired.groups.filter((g) => !CLOTHES_KEYS.includes(g.key))];
  const level = (g) => LAYERS.findIndex((d) => d.key === g.key);
  // 体の 形（服の 柄を 切り抜く）・首を 包むか は、服の 側
  return { ...haired, torso: dressed.torso, wrap: dressed.wrap, groups: groups.sort((a, b) => level(a) - level(b)) };
};

/** 絵の うしろの布を 替える */
export const withBehind = (art, behind) => ({ ...art, groups: art.groups.map((g) => (g.key === 'wearBehind' ? { ...g, shapes: behind } : g)) });
