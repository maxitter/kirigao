/**
 * 役割: 服を作るときに、種類ごとの関数が共有する値（色の決まり・首とあごの間の寸法）。
 * 入出力: wearCtx(kind, c, shape, drop, fit) → WearCtx（c = 服の色 / drop = 体を下げた量 / jawEdges() → あごの高さと、首のはしでの輪郭のふちの高さ / tuck(top)・slip(top) → えりを上へのばす長さ / plain = 無地の下地）
 */
import { chinY, HEAD_SX, hy, jawY, NECK_X } from '../base.ts';
import { mix } from '../geom.ts';
import { INK } from '../palette.ts';
import type { Wear } from './types.ts';
import { isRed, mark, NAVY, onto, over, RED, seam, SHIRT } from './wearColor.ts';

/** 首をすっかり包むえり（タートルネック・マフラー）は、上のふちを、首のはばいっぱいで輪郭の紙の下まで入れる（まん中のあごと、首のはしの輪郭のふちの、高い方より TUCK 以上、上）。えりと輪郭の間に、首を残さない */
const TUCK = 1.2;
/** 首の見えるえり（立ちえり）は、あごとえりの間に見える首の太さが、0 より大きく NECK_MIN 未満にならないようにする（線のように細い首を残さない）。そうなる輪郭では、えりを SLIP だけあごの紙の下へ入れる */
const NECK_MIN = 1.5;
const SLIP = 0.4;

export interface WearCtx {
  kind: number;
  c: string;
  fit: number;
  plain: Wear;
  top: string;
  edge: string;
  ink: string;
  tie: string;
  collar: string;
  inside: string;
  onWhite: string;
  jawEdges: () => readonly [number, number];
  tuck: (top: number) => number;
  slip: (top: number) => number;
}

export function wearCtx(kind: number, c: string, shape: number, drop: number, fit: number): WearCtx {
  let jaw: readonly [number, number] | undefined;
  /** あごの高さと、首のはしでの輪郭のふちの高さ（まん中のあごより高い）。えりをあごに合わせる服だけが求める */
  const jawEdges = () => (jaw ??= [hy(chinY(shape)) - drop, hy(jawY(shape, (NECK_X - 50) / HEAD_SX)) - drop]);
  /** えりの上のふち（高さ top）を、輪郭の紙の下まで上へのばす長さ */
  const tuck = (top: number) => Math.max(0, top + TUCK - Math.min(...jawEdges()));
  /** 上のふちがまっすぐなえり（高さ top）とあごの間の首が、線のように細くなる輪郭で、えりを上へのばす長さ */
  const slip = (top: number) => {
    // 見える首がいちばん太いのは、首のはし（あごのふちが、まん中より高い）
    const [chin, side] = jawEdges();
    const gap = Math.max(top - chin, top - side);
    return gap > 0 && gap < NECK_MIN ? gap + SLIP : 0;
  };
  const top = over(c);
  const edge = seam(c);
  const ink = mark(c);
  /** 差し色（中のシャツにしめたネクタイ・スカーフ） */
  const tie = isRed(c) ? NAVY : RED;
  const collar = mix(SHIRT, INK, 0.06);
  const inside = mix(SHIRT, INK, 0.22);
  /** 白い布を合わせる服（オーバーオール・ユニフォーム・ネクタイ・セーラー服）の、白い布の上の服の色 */
  const onWhite = onto(SHIRT, c);
  const plain: Wear = { body: c, neckline: 'crew', drop: 0, wrap: false, behind: [], under: [], on: [], front: [] };
  return { kind, c, fit, plain, top, edge, ink, tie, collar, inside, onWhite, jawEdges, tuck, slip };
}
