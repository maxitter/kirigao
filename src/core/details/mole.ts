/**
 * 役割: ほくろ（目の下・ほお・口のよこ・あご）の形と、置き場所のさがし方。
 * 入出力: mole(kind, L) → Shape[]（顔の上にそのまま描く。絶対座標。L = 目・鼻・口・めがねの位置）/ MOLE_NAMES（並びは番号と同じ）/ isChinMole(kind) → あごのほくろか / MOLE_R・MOLE_GAP・CHIN_MOLE_DX（どれも draw.ts の layout が、口・あごの置き場所を決めるのに使う）
 */
import { CHEEK_HAIR, cheekX } from '../base.ts';
import { dotFloor, mouthReach } from '../fit.ts';
import { dot, flat, type Shape } from '../geom.ts';
import type { Spots } from './spots.ts';

export const MOLE_NAMES = ['なし', '右目の下', '左目の下', '右のほお', '左のほお', '口の右', '口の左', 'あご'] as const;

/** 口の下・あごに置くほくろか（口の方が、ほくろの分だけ上で止まる） */
export const isChinMole = (kind: number) => kind === 7;

export const MOLE_R = 0.84;
/** ほくろの色: こげ茶。どの肌より暗く、目の墨よりやわらかい（目と同じ黒だと、もう1つの目・穴に見える） */
const MOLE_TINT = '#59351F';
/** ほくろと、口・めがねのふちの間に、これだけあける */
export const MOLE_GAP = 0.6;
/** 目の下・ほおのほくろは、顔の中心からこれより内側へは寄せない（鼻にかからない） */
const MOLE_IN = 6;
/** 口のよこのほくろは、口の中心からこれだけ下・これだけ外（口が広ければ、その外）。口角のななめ下（すぐ横だと、口の線のはしにくっついて見える） */
const SIDE_MOLE_DY = 2.6;
const SIDE_MOLE_DX = 6.8;
/** 口のふちは、点の列で測る。点と点の間のふくらみの分だけ、余分にはなす */
const MOLE_SLACK = 0.25;
/** あごのほくろは、顔の中心からこれだけ右 */
export const CHIN_MOLE_DX = 2.8;
/**
 * ほくろを置く所のさがし方: のぞむ所から、1歩 SPOT_STEP のます目を、近い順に見て、決まりを全部みたす最初の所に置く。
 *   近さは、横に wx・縦に wy を掛けて比べる（口のよこは横へ・目の下とほおは縦へ、先に動く）。[dx, dy] の列を、1回だけ作って使い回す
 */
const SPOT_STEP = 0.2;
function spots(wx: number, wy: number, x: readonly [number, number], y: readonly [number, number]): readonly (readonly [number, number])[] {
  const list: [number, number, number][] = [];
  for (let i = Math.round(x[0] / SPOT_STEP); i <= Math.round(x[1] / SPOT_STEP); i++) {
    for (let j = Math.round(y[0] / SPOT_STEP); j <= Math.round(y[1] / SPOT_STEP); j++) list.push([i * SPOT_STEP, j * SPOT_STEP, wx * Math.abs(i) + wy * Math.abs(j)]);
  }
  // 同じ近さなら、縦の動きの小さい方・外（下）へ動く方を先に（並びを、動かす環境によらず同じにする）
  list.sort((a, b) => a[2] - b[2] || Math.abs(a[1]) - Math.abs(b[1]) || b[0] - a[0] || b[1] - a[1]);
  return list.map(([dx, dy]) => [dx, dy]);
}
/** 髪の座標 → 頭の座標の倍率（draw.ts の HAIR_T） */
const [HAIR_SX, HAIR_SY] = [1.07, 1.06];
const LOCK_TIP = 50 + (CHEEK_HAIR.TIP_Y - 50) * HAIR_SY;
/** 目の下・ほおのほくろを置ける、いちばん外（中心から）: ほおに下りる髪の先より高い所では、その髪の内側 */
export const moleOut = (shape: number, y: number): number =>
  y - MOLE_R - MOLE_GAP >= LOCK_TIP ? Infinity : Math.min(CHEEK_HAIR.HALF * HAIR_SX, cheekX(shape, LOCK_TIP) - 50 - CHEEK_HAIR.IN * HAIR_SX) - MOLE_R - MOLE_GAP;
/** 口のよこ: 外へ・上下へ（内側へは動かさない） */
const SIDE_SPOTS = spots(1, 4, [0, 9], [-6, 4]);
/** 目の下・ほお: 下へ・顔の中心の側へ（外へも少し） */
const UNDER_SPOTS = spots(4, 1, [-10, 3], [-2, 9]);
/** あご（口の下に入らない顔だけ）: 口の下から、よこへ・上へ（なるべく低い所に残す） */
const CHIN_SPOTS = spots(1, 3, [-CHIN_MOLE_DX, 9], [-9, 0]);
/**
 * ほくろは、①顔の紙の中（ふちから FACE_MARGIN 以上内側）②口のふちから MOLE_GAP 以上はなれた所 ③めがねの下のふちより MOLE_GAP 以上、下に置く。
 *   ④目の下・ほおのほくろは、ほおに下りる髪（base.ts の CHEEK_HAIR）の内側に置く（髪に半分かくれない。どの髪型でも同じ所）
 *   のぞむ所が決まりをみたさない顔（広い口・大きい口・めがね・ほっそりした輪郭）では、決まりをみたすいちばん近い所へ動かす。
 *   あごのほくろは、口の下に置く（口の方が、ほくろの分だけ上で止まる。draw.ts の layout）。
 *   口があごの限りまで下がって、口の下に入らない顔（めがね・口ひげ・鼻をよけた顔）では、ほかのほくろと同じに、いちばん近い所へ動かす
 */
export function mole(kind: number, L: Spots): Shape[] {
  if (kind < 1 || kind > 7) return [];
  /** 左のほくろは、顔の中心で左右を返して置く。口のふちも同じ向きに返して測る（左右で形のちがう口でも、ほくろのある側のふちで測る） */
  const flip = kind === 2 || kind === 4 || kind === 6 ? -1 : 1;
  const put = (dx: number, y: number) => [flat(dot(50 + flip * dx, y, MOLE_R, MOLE_TINT))];
  const chin = isChinMole(kind);
  const chinY = chin ? Math.min(L.mouthY + Math.max(5, L.mouthDown + MOLE_R + MOLE_GAP), dotFloor(L.shape, CHIN_MOLE_DX, MOLE_R)) : 0;
  // あごのほくろが口の下に入る顔（layout が、口の下にほくろの分をあけている）は、さがさずに置く
  if (chin && chinY - L.mouthY >= L.mouthDown + MOLE_R + MOLE_GAP - 1e-9) return put(CHIN_MOLE_DX, chinY);
  const rim = mouthReach(L.mouth).pts;
  const s = L.mouthS;
  const reachX = L.mouthHalf + MOLE_R + MOLE_GAP + MOLE_SLACK;
  const side = kind === 5 || kind === 6;
  /** 目の下・ほおのほくろだけ、顔の中心へ寄せる限りがある */
  const inner = kind <= 4 ? MOLE_IN : 0;
  const ok = (x: number, y: number) => {
    if (x < inner || y > dotFloor(L.shape, x, MOLE_R) || y < L.rimY + MOLE_R + MOLE_GAP) return false;
    // 口のはば・高さの外なら、測らなくてもはなれている
    const my = y - L.mouthY;
    if (x >= reachX || my <= L.mouthUp - MOLE_R - MOLE_GAP - MOLE_SLACK || my >= L.mouthDown + MOLE_R + MOLE_GAP + MOLE_SLACK) return true;
    for (const [px, py, pad] of rim) if (Math.hypot(x - flip * px * s, my - py * s) < MOLE_R + MOLE_GAP + pad * s + MOLE_SLACK) return false;
    return true;
  };
  const under = (dx: number, dy: number) => [Math.min(L.eyeDx + dx, moleOut(L.shape, L.eyeY + dy)), L.eyeY + dy];
  const [x0, y0] = chin ? [CHIN_MOLE_DX, chinY] : side ? [SIDE_MOLE_DX, L.mouthY + SIDE_MOLE_DY] : kind <= 2 ? under(2.2, 5) : under(3.4, 9.6);
  for (const [dx, dy] of chin ? CHIN_SPOTS : side ? SIDE_SPOTS : UNDER_SPOTS) if (ok(x0 + dx, y0 + dy)) return put(x0 + dx, y0 + dy);
  // どこにも置けない顔は無いはず（tests/audit.test.mjs が確かめる）。あっても、顔の紙の外へは出さない
  return put(x0, Math.min(y0, dotFloor(L.shape, x0, MOLE_R)));
}
