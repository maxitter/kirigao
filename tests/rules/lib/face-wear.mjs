// 役割: 服の「形の決まり」のテストで使う道具（重ねた紙の見え方・反例を組む紙）。
// 入出力: layered(服) → 重ねた後に見える紙 ／ cutPaper・strokeOf → 反例を組む紙と線。buttonRow(図形) → ボタンの並び [高さ, 半径] の列。CHEST = 胸まわりを塗る範囲。
import { raster } from '../../../src/audit/auditPaint.ts';
import { shoulders } from '../../../src/core/base.ts';
import { pathPoints } from '../../../src/core/geom.ts';
import { RES } from './face-paint.mjs';

/** 首まわりと 胸を、紙の下のはし（130）まで塗る範囲 */
export const CHEST = { x: 20, y: 70, span: 60 };
export const CHEST_SIZE = CHEST.span * RES;

/** 地と はっきり違う、と言える 色の遠さ（RGB の距離。白い服 × 白い線 は 18・濃い地の上の 縫い目は 30 〜 60） */
export const STAND_OUT = 80;

/** 1つのパスに並べた 丸（ボタン）: [まん中の高さ, 半径] の列。丸でない輪のある紙・3つより少ない紙は 空 */
export const buttonRow = (sh) => {
  if (sh.k !== 'p' || !sh.f) return [];
  const rings = pathPoints(sh.d).map((loop) => {
    const [xs, ys] = [loop.map(([x]) => x), loop.map(([, y]) => y)];
    const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    return Math.abs(w - h) < 0.1 && w < 4 ? [(Math.max(...ys) + Math.min(...ys)) / 2, h / 2] : null;
  });
  return rings.length >= 3 && rings.every(Boolean) ? rings : [];
};

/** 服の紙（下から: 中に着る物・肩の紙・柄・えり）を重ねて塗り、画素ごとの いちばん上の紙の番号を出す（影は塗らない。柄は 肩の紙の中だけ） */
export const layered = (w) => {
  const torso = { k: 'p', d: shoulders(w.neckline, w.drop), f: w.body };
  const list = [...w.under, torso, ...w.on, ...w.front];
  const inside = raster([torso], undefined, RES, CHEST);
  const top = new Int16Array(CHEST_SIZE * CHEST_SIZE).fill(-1);
  list.forEach((sh, i) => raster([sh], undefined, RES, CHEST).forEach((v, p) => { if (v && (!w.on.includes(sh) || inside[p])) top[p] = i; }));
  return { list, top, at: (x, y) => top[Math.floor((y - CHEST.y) * RES) * CHEST_SIZE + Math.floor((x - CHEST.x) * RES)], color: (i) => (i < 0 ? null : (list[i].f ?? list[i].s)) };
};
export const cutPaper = (d, f) => ({ k: 'p', d, f });
export const strokeOf = (d, s, w) => ({ k: 'p', d, s, w });

/** 影の線（前の重なり・合わせ目）が、地より これだけ暗い（明るさ 0 〜 255。いちばん差の小さい 黒い布で 20） */
export const DARKER = 15;
