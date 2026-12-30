// 役割: 帽子の横で切った髪・巻く物のはし・あきの色・帯の段（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint } from '../../../src/audit/auditPaint.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { hat } from '../../../src/core/hats.ts';
import { RES, every } from './hairBase.mjs';

/** つばのある かぶる帽子: [番号, 山の紙の番目, つばの紙の番目, 山の すその角の高さ]（hats.ts の front の並び。山の下の辺の 深さ・向きは 帽子ごとに ちがうので、角の高さは 表に書く） */
export const VISORED = [
  [1, 0, 2, 37],
  [17, 1, 0, 36.4],
];
// ⑪帽子の高さで切った髪（深くかぶる帽子は、帽子の高さより上の髪を描かない。帽子より横へ広い髪は、帽子の角から丸く収める）
/** 段・切り口を測る格子（1単位 8 画素）・見えてよい幅（枠の座標）・うしろ髪の全部と組ませる前髪（なし・ぱっつん・つんつん・くるくる・ツイストパーマ・かきあげ。巻いた うしろ髪は 巻いた前髪〔0・18・34〕としか 組まない）。ほかの前髪は sideFaces が足す */
export const SIDE_RES = 8;
export const SIDE_FRONTS = [0, 3, 14, 18, 34, 35];
/**
 * 帽子の横を見る顔: 髪を切る帽子の全部について、[帽子, うしろ髪, 前髪, 絵] の並び。
 *   1. 丸く収めた弧のある顔は 全部（前髪の全部 × うしろ髪の全部 から、弧のある物を 残らず拾う）
 *   2. 弧の無い顔（横線で切る顔）は、SIDE_FRONTS × うしろ髪の全部 と、前髪の全部 × うしろ髪なし（弧の無い 1万3千の顔を 全部 画素にすると、このテストだけで 1分を こえる。
 *      弧の無い うしろ髪は、帽子の横から 外へ出ない髪なので、切り口が出るとすれば 前髪の幅で決まる）
 *   うしろ髪が 絵に出ていない顔（組み合わせの決まり pairs.ts で 描かない組）は、うしろ髪なしと 同じ絵なので 数えない
 */
export const backShown = (art) => art.groups.some((g) => (g.key === 'hairBehind' || g.key === 'hairOver') && g.shapes.length > 0);
export let sideFacesKept;
export const sideFaces = () => (sideFacesKept ??= every('hat').filter((kind) => hat(kind, '#333333').hatY !== null).flatMap((kind) => every('back').flatMap((back) => every('front').flatMap((bangs) => {
  const art = faceArt({ ...BASE, hat: kind, front: bangs, back });
  if (back !== 0 && !backShown(art)) return [];
  return art.hatClip || back === 0 || SIDE_FRONTS.includes(bangs) ? [[kind, back, bangs, art]] : [];
}))));
/**
 * 小道具: ふちに山の無い 丸い大きな髪（半径 35.5 の丸 1枚＝雲の形にする前のアフロ）。うしろ髪の紙を これに置きかえる。
 * 「帽子より 横へ広い 丸い髪」で作る反例を、いまのアフロ（ふちが 山の連なり・帽子の下では 山を数え直す）の形に よらないようにする
 */
export const roundHair = (art) => ({ ...art, groups: art.groups.map((g) => (g.key === 'hairBehind' ? { ...g, shapes: [{ k: 'c', x: 50, y: 39.5, r: 35.5, f: g.shapes[0].f }] } : g)) });
/** 絵を塗って、かぶり物の層だけを 別の紙に 置きかえた絵も 測れるようにする（反例の小道具） */
export const wearing = (art, shapes) => ({ ...art, groups: art.groups.filter((g) => g.key !== 'hatBehind').map((g) => (g.key === 'hat' ? { ...g, shapes } : g)) });
/** 高さの行ごとに、左右の いちばん外に見えている紙が かぶり物である行の数（枠の座標の高さ）: [左, 右] */
export const wrapSides = (art) => {
  const p = paint(art, RES);
  const at = p.keys.indexOf('hat');
  const counts = [0, 0];
  for (let y = 0; y < 56 * RES; y++) {
    const row = [...p.top.subarray(y * p.size, (y + 1) * p.size)];
    const lo = row.findIndex((v) => v >= 0);
    if (lo < 0) continue;
    if (row[lo] === at) counts[0]++;
    // 右は、頭のうしろにある 結び目の たれ（hatBehind）と しっぽ（hairTail。横で結ぶ髪）を除いて見る
    let hi = row.length - 1;
    while (hi >= 0 && (row[hi] < 0 || p.keys[row[hi]] === 'hatBehind' || p.keys[row[hi]] === 'hairTail')) hi--;
    if (hi >= 0 && row[hi] === at) counts[1]++;
  }
  return counts.map((n) => n / RES);
};
/** 帯のはしが 頭（髪）の輪郭まで届いて いちばん外に見えている高さ（枠の座標）の下限 */
export const WRAP_MIN = 2;
/** うしろ向きキャップの絵の、穴を うめる髪の紙を 帽子の層から分けた絵（層の名前は hairFilled） */
export const HOLE_FILL = hat(18, '#888888').holeFill;
export const HOLE_FILLS = [HOLE_FILL, hat(18, '#888888').bareHoleFill];
export const splitHole = (art) => ({ ...art, groups: art.groups.flatMap((g) => (g.key === 'hat' && HOLE_FILLS.includes(g.shapes[0].d) ? [{ ...g, key: 'hairFilled', shapes: [g.shapes[0]] }, { ...g, shapes: g.shapes.slice(1) }] : [g])) });
export const tint = (a, b) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));
// ---- 帽子・髪かざり 3 回目（帽㉒〜帽㉕）。反例は、直す前の形を ここに書いた物（変わらない形） ----
/** 帯が 頭（髪）の右の輪郭から 外へ出る量の、いちばん大きい所（枠の座標）と、上から 1.5 下りる間の いちばん大きい 増え方（かど） */
export const wrapStep = (face, band) => {
  const R = 16;
  const bald = paint(faceArt({ ...BASE, ...face, hat: 0 }), R);
  const p = paint(wearing(faceArt({ ...BASE, ...face }), [band]), R);
  const at = p.keys.indexOf('hat');
  const right = (q, y, ok) => { let x = q.size - 1; while (x > 0 && !ok(q.top[y * q.size + x])) x--; return x; };
  const out = [];
  for (let y = 0; y < 60 * R; y++) out.push(Math.max(0, right(p, y, (v) => v === at) - right(bald, y, (v) => v >= 0)) / R);
  return [Math.max(...out), Math.max(...out.map((v, y) => v - (out[y - 1.5 * R] ?? 0)))];
};
/** 帯が 頭の輪郭から 外へ出る量・急に増える量の 上限。大きいと、頭の 左右の肩に かどが付いて見える */
export const WRAP_OUT = 0.4;
export const WRAP_STEP = 0.22;
