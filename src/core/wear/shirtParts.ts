/**
 * 役割: シャツ類（シャツ・ネクタイ・ポロ・ブラウス・セーラー服・チェックシャツ）と、上着の中のシャツ・ネクタイの部品の形（パスの定数）。
 * 入出力: 定数だけ（FLAP*・STAND_IN・SHIRT_PANEL・SAILOR_LINES・PLACKET・TIE_*・CHECK_*）。使うのは wearShirts・wearJacket
 */
import { fill, pathPoints } from '../geom.ts';
import { r2 } from './round.ts';
import { BELOW, SHIRT } from './wearColor.ts';
import { keep, loopPath, type P, pair } from './wearPaper.ts';

// ---- シャツ ----
/** シャツのえり（右）。首に沿って下り、前の中心で合わさる。先はとがる。左右のえりの間に肌は残さない（首まわりは crew。合わせ目のすぐ下から身ごろ） */
export const FLAP = 'M60 75.6 C58.8 79.6 55 83.4 50.3 85.8 L57.6 91.2 L64.4 79.2 Z';
/**
 * チェックシャツのえりの柄（左右）。身ごろと同じチェックをななめに置き、えりの形で切る（帯の先がふちの手前で終わらない）: 外のふちに平行な帯1本と、それに直角な帯2本
 *   図形は、点の列を直線で切って作る（u = 外のふちに沿う向き・v = それに直角で内へ）
 */
export const FLAP_CHECK = (() => {
  // えりの紙は同じ色の線で 0.3 ふとる（soft）。柄もそのふちまで届くように、えりの形をまん中（58, 83.4）から少し広げて切る
  const flap = pathPoints(FLAP, 8)[0].map(([x, y]) => [58 + (x - 58) * 1.07, 83.4 + (y - 83.4) * 1.05] as const);
  const [ox, oy] = [64.4, 79.2];
  const [ux, uy] = [(57.6 - ox) / 13.79, (91.2 - oy) / 13.79];
  const [vx, vy] = [-uy, ux];
  const band = (dir: P, from: number, w: number) => pair(loopPath(keep(keep(flap, [ox, oy], dir, from, 1), [ox, oy], dir, from + w, -1)));
  return [band([vx, vy], 2.4, 2.6), band([ux, uy], 1.4, 2.6), band([ux, uy], 8, 2.6)].join(' ');
})();
/** シャツのえりの内側（首の紙の上に、えりの内のふちに沿って左右とも細く見える。白いえりでも首との境が分かる） */
export const FLAP_IN = 'M50 84.7 C54.2 82.2 57.8 79 60 75.3 L60.2 80 L50 87.4 L39.8 80 L40 75.3 C42.2 79 45.8 82.2 50 84.7 Z';
/** ネクタイをしめたシャツのえり（右）。のどもとで閉じる */
export const FLAP_TIE = 'M60 75.6 C58.8 79.6 55.6 82 51.9 82.5 L57.2 90.6 L64.4 79.2 Z';
/** 上着の下の、ネクタイをしめたシャツのえり（右）。先は上着のえりの下に入る */
export const FLAP_SMALL = 'M60 75.6 C58.8 79.6 55.6 82 51.9 82.5 L56.4 88.8 L63.8 79.2 Z';
/** のどもとで閉じたシャツの首まわり（えりの内側。首の紙の上に細く見える）と、その下の身ごろ */
export const STAND_IN = 'M50 81.5 C54.4 81.5 57.2 77.9 60 75.2 L61 79 L57 90 H43 L39 79 L40 75.2 C42.8 77.9 45.6 81.5 50 81.5 Z';
export const SHIRT_PANEL = fill('M50 84 L58 84 L53.5 101 H46.5 L42 84 Z', SHIRT);
/** ポロシャツのえり（右）。シャツより小さい。外側はまっすぐで、先はとがる */
export const FLAP_POLO = 'M60 75.6 C58.8 79.6 55 83.2 50.3 85.6 L56.4 89.4 L63.6 79.2 Z';
/** 丸えり（右）。首のはしにぴったり沿って始まり、花びらの形に外へ出る */
export const FLAP_ROUND = 'M60 76 C64.4 77.6 66 82.2 63 85.8 C60.2 89 54.6 89.2 50.3 86.6 L50.3 85 C54.8 85 58.4 81.4 60 76 Z';
/** 丸えりの内側（首の紙の上に、えりの内のふちに沿って左右とも細く見える） */
export const ROUND_IN = 'M50 84.1 C54.2 84.1 57.4 80.6 60 75.7 V82 L50 87 L40 82 V75.7 C42.6 80.6 45.8 84.1 50 84.1 Z';
/**
 * セーラー服のえりの2本線（左右）。肩の線をこえて背中のえりへ続くので、線をえりの外までのばしてから、えりの上のふち（60.2・78.2 → 75.4・82.6。紙は 0.3 ふとる）で切る（丸いはしが肩の手前で終わると、えりに置いた棒に見える）
 */
export const SAILOR_LINES = ['M73.9 82.2 C67.8 87.8 60.6 92 52.4 94.6', 'M71.6 81.55 C65.8 86.8 59.4 90.6 51.6 93.2'].map((d) => {
  const spine = pathPoints(d, 16)[0];
  const [[ax, ay], [bx, by]] = spine;
  const pts: P[] = [[ax + (ax - bx) * 3, ay + (ay - by) * 3], ...spine];
  const side = (w: number) => pts.map(([x, y], i): P => {
    const [[px, py], [qx, qy]] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const len = Math.hypot(qx - px, qy - py);
    return [x - ((qy - py) / len) * w, y + ((qx - px) / len) * w];
  });
  return pair(loopPath(keep([...side(0.36), ...side(-0.36).reverse()], [60.2, 78.2], [-0.278, 0.961], -0.3, 1)));
}).join(' ');
/** 前立ての帯（まん中。紙の下のはしまで） */
export const PLACKET = `M48.1 84 H51.9 V${BELOW} H48.1 Z`;

// ---- ネクタイ ----
/**
 * 結び目。はばは首（20）の 3 〜 4 分の 1（細いとひもに見える）。
 * 上のふちは、左右のえりの下から出てくる1つの丸み（えりの開きの中に角を置かない。角があると、えりの先の上に細いとがりが乗って見える）
 */
export const TIE_KNOT = 'M46.9 83.3 Q50 80.9 53.1 83.3 L53.5 84.2 L52.2 87.4 H47.8 L46.5 84.2 Z';
/** シャツの上のネクタイのたれ: 結び目の下から紙の下のはしまで、まっすぐ少しずつ広がる（途中で同じはばになると、びんの形に見える） */
export const TIE_LONG = `M47.9 87.2 H52.1 L55.4 ${BELOW} H44.6 Z`;
/** 上着の中のネクタイのたれ。はばをほとんど変えず、左右にシャツが見える帯のまま上着の合わせ目へ入る（太いと、開きの V に切られてひし形に見える） */
export const TIE_IN = 'M48.1 87.2 H51.9 L52.3 101 H47.7 Z';
const tieHalf = (y: number) => 1.9 + (0.4 * (y - 87.2)) / 13.8;
/** ネクタイのななめのしま（たれの左右のふちにそろえて切る） */
export const TIE_STRIPES = [89.4, 92.6, 95.8]
  .map((y) => {
    const at = (h: number, side: number) => `${r2(50 + side * tieHalf(h))} ${r2(h)}`;
    return `M${at(y + 0.9, -1)} L${at(y - 0.9, 1)} L${at(y + 0.4, 1)} L${at(y + 2.2, -1)} Z`;
  })
  .join(' ');

/** チェックの帯の間かく・はば（たて・よこ同じ） */
const [CHECK_STEP, CHECK_W] = [10, 3.4];
export const CHECK_BANDS = [
  ...Array.from({ length: 11 }, (_, i) => { const x = r2(CHECK_STEP * i - 5 - CHECK_W / 2); return `M${x} 74 H${r2(x + CHECK_W)} V${BELOW} H${x} Z`; }),
  ...Array.from({ length: 5 }, (_, i) => { const y = r2(87 + CHECK_STEP * i - CHECK_W / 2); return `M-16 ${y} H116 V${r2(y + CHECK_W)} H-16 Z`; }),
].join(' ');
/** 細い線。まん中（x 50）のたて線は引かない（ボタンの後ろで串に見える） */
export const CHECK_LINES = `${Array.from({ length: 11 }, (_, i) => i).filter((i) => i !== 5).map((i) => `M${CHECK_STEP * i} 74 V${BELOW}`).join(' ')} ${Array.from({ length: 5 }, (_, i) => `M-16 ${82 + CHECK_STEP * i} H116`).join(' ')}`;
