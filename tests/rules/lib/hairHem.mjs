// 役割: おろした髪・ボブ・えりあし・サイドポニーの、すそとふち（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { paint, raster } from '../../../src/audit/auditPaint.ts';
import { RES, SIZE, STAGE_BOX, STAGE_SIZE, isHair, isTie } from './hairBase.mjs';
import { strandOf } from './hairTied.mjs';

/** ボブの切り口: 横の髪の すぐ下に のぞく、うしろの紙の高さの いちばん大きい値（枠の座標。切り口が 二重に見える） */
export const DOUBLE_EDGE = 0.5;
export const doubleEdge = (art) => {
  const p = paint(art, RES);
  const name = (q) => (p.top[q] < 0 ? '' : String(p.keys[p.top[q]]));
  let worst = 0;
  for (let x = 72 * RES; x < 82 * RES; x++) {
    let y = SIZE - 1;
    while (y >= 0 && !isHair(name(y * SIZE + x))) y--;
    const low = y;
    while (y >= 0 && name(y * SIZE + x).startsWith('hairBehind')) y--;
    if (y >= 0 && ['hairOver', 'hairFrontFree'].includes(name(y * SIZE + x))) worst = Math.max(worst, (low - y) / RES);
  }
  return worst;
};
/** 顔の横に下ろす 細い髪の 外のはし（まん中からの はば。枠の座標）。これより外は、頭の外・耳の外 */
export const WISP_OUT = 28.5;
export const wispOut = (art) => {
  const p = paint(art, RES);
  const i = p.keys.indexOf('hairOver');
  return i < 0 ? 0 : p.top.reduce((far, t, q) => (t === i ? Math.max(far, Math.abs(((q % SIZE) + 0.5) / RES - 50)) : far), 0);
};
/** 服の手前へ 下ろした髪の 先の高さ（枠の座標）。枠の下のはし（100）の このあたりで終わると、アイコンで 毛先だけが 切れて見える */
export const FRAME_END = [97.5, 103];
export const lowEnds = (art) => art.groups.filter((g) => g.key === 'hairShoulder' || g.key === 'hairOver').flatMap((g) => g.shapes.map((sh) => (Math.floor(raster([sh], g.t, RES, STAGE_BOX).lastIndexOf(1) / STAGE_SIZE) + 1) / RES + STAGE_BOX.y));
export const cutAtFrame = (art) => { const low = Math.max(0, ...lowEnds(art)); return low > FRAME_END[0] && low < FRAME_END[1]; };
/** ボブの すそ: 首の横から外へ、列ごとの いちばん下の髪の 高さ・それが どの層か・横の髪が 見えている列か */
export const hemOf = (art) => {
  const p = paint(art, RES);
  // 前髪がわの つなぎの紙は、横の髪と 同じ色の ひと続きの面（draw.ts の joined）
  const keyAt = (q) => (p.keys[p.top[q]] === 'hairFrontFree' ? 'hairOver' : String(p.keys[p.top[q]]));
  const out = [];
  for (let x = 61 * RES; x < 84 * RES; x++) {
    let y = SIZE - 1;
    while (y > 50 * RES && !(p.top[y * SIZE + x] >= 0 && isHair(p.keys[p.top[y * SIZE + x]]))) y--;
    // 横の髪が 見えている列か（耳の下のはし 60 より下）
    let side = false;
    for (let v = 60 * RES; v <= y; v++) if (keyAt(v * SIZE + x) === 'hairOver') side = true;
    // 顔の紙の上で終わる髪（ほおに かかる 前髪の毛先・ほおの うしろへ入った髪）は、すそ ではない（ほおの広い輪郭で、毛先を すその段と 数えていた）
    const onFace = p.top[(y + 1) * SIZE + x] >= 0 && p.keys[p.top[(y + 1) * SIZE + x]] === 'head';
    if (y > 50 * RES && !onFace) out.push({ side, y: y / RES, key: keyAt(y * SIZE + x) });
  }
  return out;
};
/** 横の髪の 下から、うしろの髪が のぞく 列の はば */
export const underSide = (art) => hemOf(art).filter((h) => h.side && h.key !== 'hairOver').length / RES;
/** すその 段（横の髪と うしろの髪の さかいで、となりの列との 高さの差） */
export const hemStep = (art) => {
  const hem = hemOf(art);
  return hem.reduce((most, h, i) => (i && h.key !== hem[i - 1].key ? Math.max(most, Math.abs(h.y - hem[i - 1].y)) : most), 0);
};
export const HEM_UNDER = 0.8;
export const HEM_STEP = 1;
/** 頭の横で、いちばん外に見える髪が うしろの紙（hairBehind）である 面積（右。高さ 48〜84） */
export const seamSide = (art) => {
  const p = paint(art, RES);
  let n = 0;
  for (let y = 48 * RES; y < 84 * RES; y++) for (let x = SIZE - 1; x > SIZE / 2; x--) {
    const t = p.top[y * SIZE + x];
    if (t < 0) continue;
    if (!String(p.keys[t]).startsWith('hairBehind')) break;
    n++;
  }
  return n / RES ** 2;
};
/** 耳の あたりだけで 終わる 短い束（hairOver・hairShoulder の 1枚で、いちばん下が 耳たぶの すぐ下 STUB_LOW より上）の数。耳の手前・耳の外に 舌の形の 切れはしとして 残る */
export const STUB_LOW = 66;
export const earStubs = (art) => art.groups.filter((g) => ['hairOver', 'hairShoulder'].includes(g.key)).flatMap((g) => g.shapes.filter((sh) => {
  const m = raster([sh], g.t, RES, STAGE_BOX);
  return Math.floor(m.lastIndexOf(1) / STAGE_SIZE) / RES + STAGE_BOX.y < STUB_LOW;
})).length;
/** サイドポニーの 結び目の まん中と、耳の紙の いちばん外の 横の 距離の 上限・耳の 上のはしより 上に ある 高さの 上限・束が あごより 下へ 下りる 長さの 下限（枠の座標） */
export const SIDE_NEAR = 6;
export const SIDE_OVER_EAR = 6;
export const SIDE_FALL = 8;
/** サイドポニー: 耳の 高さで 頭の 横に 結び（耳たぶに 付けない）、束は 顔の 外を あごより 下まで 下りる（ひとつ結びは 首の うしろ・あごより 下で 結ぶ。結び目の 高さで 見分ける） */
export const sideTieFaults = (art) => {
  const { strand, knot, t } = strandOf(art, 'hairShoulder', 0);
  const at = (mask) => { const q = [...mask.keys()].filter((i) => mask[i]); return { x: q.map((i) => (i % STAGE_SIZE) / RES + STAGE_BOX.x), y: q.map((i) => Math.floor(i / STAGE_SIZE) / RES + STAGE_BOX.y) }; };
  const layer = (key) => { const g = art.groups.find((it) => it.key === key); return at(raster(g.shapes, g.t, RES, STAGE_BOX)); };
  const [k, e, head, lock] = [at(raster([knot], t, RES, STAGE_BOX)), layer('ears'), layer('head'), at(raster([strand], t, RES, STAGE_BOX))];
  const mid = (v) => (Math.min(...v) + Math.max(...v)) / 2;
  const band = at(raster([art.groups.find((g) => g.key === 'hairShoulder').shapes.find(isTie)], t, RES, STAGE_BOX));
  return [
    (mid(k.y) < Math.min(...e.y) - SIDE_OVER_EAR || mid(k.y) > mid(e.y)) && `結び目が 耳の高さに 無い（${mid(k.y).toFixed(1)}・耳の まん中 ${mid(e.y).toFixed(1)}）`,
    Math.abs(mid(k.x) - Math.max(...e.x)) > SIDE_NEAR && `結び目が 頭の横に 無い（${(mid(k.x) - Math.max(...e.x)).toFixed(1)}）`,
    Math.max(...band.y) > mid(e.y) && Math.min(...band.y) < Math.max(...e.y) + 1 && '結び目が 耳たぶに くっつく',
    Math.min(...lock.x) < Math.max(...head.x) && '束が 顔の うしろから 出る',
    Math.max(...lock.y) < Math.max(...head.y) + SIDE_FALL && '束が あごの下まで 下りない',
  ].filter(Boolean);
};
/** 巻き毛の ふぞろいさ: 山（アフロは ふちの弧の弦・パーマは 丸い紙の 横の半径）の、いちばん大きい物 ÷ いちばん小さい物 */
export const uneven = (sizes) => Math.max(...sizes) / Math.min(...sizes);
export const arcsOf = (d) => {
  const out = [];
  let [px, py] = [0, 0];
  for (const [, cmd, body] of d.matchAll(/([MLA])([^MLAZ]*)/g)) {
    const [x, y] = body.trim().split(/\s+/).map(Number).slice(-2);
    if (cmd === 'A') out.push(Math.hypot(x - px, y - py));
    [px, py] = [x, y];
  }
  // はしの 2つ（耳の うしろへ 入る 終わりの山）は のぞく
  return out.slice(1, -1);
};
export const CURL_UNEVEN = 1.2;
export const curlFaults = (sizes, whorls) => [...(uneven(sizes) < CURL_UNEVEN ? [`山の大きさが そろっている（${uneven(sizes).toFixed(2)}）`] : []), ...(whorls ? [] : ['巻き毛の うずが無い'])];
export const curlLines = (art) => art.groups.filter((g) => ['hairBehind', 'hairTail'].includes(g.key)).flatMap((g) => g.shapes).filter(isTie).length;
/** アフロと パーマの 見分け: 山の数・大きさ、うしろ髪の紙の 横はば、うずの有無 */
export const AFRO_HILLS = 14;
export const AFRO_WIDER = 1.12;
export const afroOrPerm = (afroArt, permArt) => {
  const span = (art) => { const g = art.groups.find((it) => it.key === 'hairBehind'); const m = raster(g.shapes, g.t, RES, STAGE_BOX); const x = [...m.keys()].filter((q) => m[q]).map((q) => q % STAGE_SIZE); return (x.reduce((a, b) => Math.max(a, b)) - x.reduce((a, b) => Math.min(a, b))) / RES; };
  const arcs = arcsOf(afroArt.groups.find((g) => g.key === 'hairBehind').shapes[0].d);
  const wide = span(afroArt) / span(permArt);
  return [...(arcs.length < AFRO_HILLS ? [`山が ${arcs.length} だけ（大きな玉＝パーマに見える）`] : []), ...(wide < AFRO_WIDER ? [`大きさが パーマと 変わらない（${wide.toFixed(2)} 倍）`] : []), ...(curlLines(afroArt) ? ['うずが 見える'] : [])];
};
