/**
 * 役割: かぶり物（帽子・かざり・ヘッドホン）の ふちに残る 小さな髪（点・すじ）を、塗り分けた画素で見つける（開発用。配る物には入れない）。
 *   決まり: かぶり物に ふれている、ほかの髪から はなれた 髪の かたまりは、ひと目で 髪と読める大きさにする。
 *     点・すじ: 面積が 下の線引き 未満、または 面積 FRINGE_LONG□ 未満で 幅か高さが FRINGE_MIN_SIDE 未満（細くても、長い毛束は 髪と読める）
 *     線引き: 深くかぶる帽子（hatY あり）は FRINGE_MIN_DEEP□・かざり（深くかぶらない物）は FRINGE_MIN_DECO□（帽子は 前髪の ほとんどを かくすので、ふちの下に 1つだけ 残る 毛先は、小さいと 点に見える。かざりは まわりの髪が 見えているので、かざりが 切りはなした 毛先は 髪と読める）
 *     面積 FRINGE_DUST□ 未満は、ふちの丸めの差（数えない）
 * 入出力: hatDots(art, minArea, res = 4) → 点・すじの説明の配列（「面積□ 幅×高さ (まん中の x, y) 層の名前」。無ければ 空）
 *   art … faceArt の戻り値 / minArea … 面積の線引き（fringeMin(かぶり物の番号) で求める）/ res … 1単位あたりの画素の数（4 で 0.25 きざみ）
 *         fringeMin(hat) → その かぶり物の 面積の線引き
 *   かたまり: 見えている髪（名前が hair で始まる層）の画素を、8方向で つないだ物。「ふれている」は、となりの画素に かぶり物（hat で始まる層）が見えている
 */
import { paint } from './auditPaint.ts';
import type { FaceArt } from '../core/draw.ts';
import { hat } from '../core/hats.ts';

/** これより小さい かたまりは、ふちの丸めの差 */
export const FRINGE_DUST = 0.25;
/** これより小さい かたまりは 点（深くかぶる帽子・かざり） */
export const FRINGE_MIN_DEEP = 2;
export const FRINGE_MIN_DECO = 1.25;
export const fringeMin = (kind: number): number => (hat(kind, '#000000').hatY === null ? FRINGE_MIN_DECO : FRINGE_MIN_DEEP);
/** 幅か高さが これより小さい かたまりは すじ（面積 FRINGE_LONG 未満のとき） */
export const FRINGE_MIN_SIDE = 1;
export const FRINGE_LONG = 8;

export function hatDots(art: FaceArt, minArea: number, res = 4): string[] {
  const p = paint(art, res);
  const N = p.size;
  const keys = art.groups.map((g) => String(g.key));
  const kind = keys.map((k) => (k.startsWith('hair') ? 1 : k.startsWith('hat') ? 2 : 0));
  const kindAt = (i: number) => (p.top[i] < 0 ? 0 : kind[p.top[i]]);
  const seen = new Uint8Array(N * N);
  const found: string[] = [];
  for (let s = 0; s < N * N; s++) {
    if (seen[s] || kindAt(s) !== 1) continue;
    const stack = [s];
    seen[s] = 1;
    let [n, x0, x1, y0, y1, hat] = [0, N, 0, N, 0, 0];
    const by = new Map<string, number>();
    while (stack.length) {
      const i = stack.pop()!;
      const [x, y] = [i % N, Math.floor(i / N)];
      n++;
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      by.set(keys[p.top[i]], (by.get(keys[p.top[i]]) ?? 0) + 1);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [xx, yy] = [x + dx, y + dy];
          if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue;
          const j = yy * N + xx;
          const k = kindAt(j);
          if (k === 2) hat++;
          if (k === 1 && !seen[j]) {
            seen[j] = 1;
            stack.push(j);
          }
        }
      }
    }
    if (!hat) continue;
    const area = n / (res * res);
    const [w, h] = [(x1 - x0 + 1) / res, (y1 - y0 + 1) / res];
    if (area < FRINGE_DUST) continue;
    if (area < minArea || (area < FRINGE_LONG && Math.min(w, h) < FRINGE_MIN_SIDE)) {
      const layers = [...by].sort((a, b) => b[1] - a[1]).map(([k]) => k);
      found.push(`${area.toFixed(2)}□ ${w.toFixed(2)}×${h.toFixed(2)} (${((x0 + x1 + 1) / 2 / res).toFixed(1)}, ${((y0 + y1 + 1) / 2 / res).toFixed(1)}) ${layers.join('+')}`);
    }
  }
  return found;
}
