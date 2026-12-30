/**
 * 役割: 帽子・髪かざりの形（純粋なデータ）。
 * 入出力: hat(kind, color) → { behind（頭より後ろ）, front（いちばん手前）, hatY, hemX?, bareLift?, bareFront?, lowFront?, holeFill?, bareHoleFill?, overEars? }
 *   hatY: 深くかぶる帽子のとき、これより上の髪は描かない（帽子から髪がはみ出さないように）。かざりは null
 *         帽子の紙の下にかくれる高さにする: すその角（帽子の座標）を頭の座標に直した高さより上（下にすると、すそと髪の間にすき間があく。点検 V12）
 *   hemX: 髪を切る高さでの、帽子の右のはしの x（帽子の座標）。山がすそより広い帽子（キャスケット・ベレー帽）は、山のいちばん広い所。つばが髪の切り口をかくしきらない帽子に付ける（つばの広い麦わら帽子・中折れハットには付けない）。
 *         髪がこれより横へ広いとき、切り口を丸く収める（hatSide.ts）
 *   bareLift: 髪の無い頭にじかにのせるとき（draw.ts の BARE_T）、上へずらす量（枠の座標）。マイナスは下へ。下のふちが、おでこのまん中で枠の高さ 39.9〜41.95 に来るように決める（高いと、ちょこんとのって見える・低いと、目がいちばん上の時にめがねをかくす。tests/pattern-hat.test.mjs が見る）
 *   bareFront: 髪の無い頭にじかにのせるときの front（あれば、front の代わりに描く）。頭の大きさに縮めると位置が合わなくなる部品（ヘッドホンの耳当て）を、その分ずらした形。つばの無い帽子（ベレー帽・角帽・うしろ向きキャップ）は、下のふちを深くした形（BARE_DEEP）。輪郭で終わる帯（カチューシャ・ヘアバンド）は、頭の輪郭にはしを合わせた形
 *   lowFront: 低いツーブロック（上の髪が頭に沿う低い形。hairFront.ts の low）にのせるときの front（あれば、front・bareFront の代わりに描く。置き方は同じ）。帯を低い髪のてっぺんの丸みに沿わせた形（カチューシャ・ヘッドホン・ヘアバンド）。
 *     ふつうの形をたてにつぶすと、帯がてっぺんだけ細くなる。ただ下げると、はしが耳の上からずれる
 *   holeFill: 帽子の穴の中をうめる髪の面（帽子の座標のパス。前髪のある頭だけ、draw.ts が髪の色で帽子の紙のすぐ下に敷く）
 *   bareHoleFill: 同じ物の、頭の大きさでかぶる時の形（bareFront の穴の場所）。上に髪がある頭（深い帽子の下のツーブロック・ソフトモヒカン）だけ敷く。坊主は敷かない（穴から額の肌が見える）
 *   overEars: 耳をおおう物（ヘッドホン）。耳の紙も耳かざりも置かない（耳あての外に、半端にのぞかない）
 *   inner: 輪になったかぶり物（王冠）の、奥のふちの枚数（front の先頭から）。髪が輪の中から上へ出る顔では、draw.ts がこの紙を髪のうしろへ回す（hatBehind の層）
 *   BAND_ENDS・HACHIMAKI・TIARA … 帯・はちまき・王冠の自分の寸法（置き方と、hatUnder.ts がここから読む）
 *   HAT_NAMES（並びは番号と同じ）/ hasHatColor(kind) … 色を選べるか / hatCoversEars(kind) … 耳をおおうか（overEars）
 */
import { fill, flat, flip, line, lower, mix, oval, soft, sym, type Shape } from './geom.ts';
import { INK, WHITE } from './palette.ts';

export const HAT_NAMES = ['なし', 'キャップ', 'ニット帽', 'ポンポンニット', 'バケットハット', '麦わら帽子', 'ベレー帽', 'カチューシャ', 'リボン', 'ヘアピン', '花かざり', 'ヘッドホン', 'はちまき', '学生帽', '角帽', '王冠', '中折れハット', 'キャスケット', 'うしろ向きキャップ', 'ヘアバンド'] as const;

const GOLD = '#E3BC55';
const STRAW = '#E9CF95';

export const hasHatColor = (kind: number) => kind !== 0;
export const hatCoversEars = (kind: number) => hat(kind, INK).overEars === true;

const r2 = (v: number) => Math.round(v * 100) / 100;
/**
 * 帽子のすそ（山のすそ・リボン・折り返しの上下のふち）は、頭の丸みに沿う弧にする。まっすぐな線で終えない（板を立てたように見える）。
 *   hem: 右の角 (x, y) から、まん中 (50, y + sag) へ下がる弧（まん中で水平）/ rim: まん中 (50, y + sag) から、右の角 (x, y) へ上がる弧
 *   sag は、つばの見え方に合わせる（上から見たつば＝だ円なら大きく、横から見たつば・折り返しなら小さく）
 */
const hem = (x: number, y: number, sag: number) => `Q${r2(50 + (x - 50) * 0.5)} ${r2(y + sag)} 50 ${r2(y + sag)}`;
const rim = (x: number, y: number, sag: number) => `M50 ${r2(y + sag)} Q${r2(50 + (x - 50) * 0.5)} ${r2(y + sag)} ${x} ${y}`;
/** 髪・帽子の座標は、画面ではたて長に写る。画面で丸く見せる物は、たての半径をこれだけつぶす */
const ROUND = 0.86;
/** 画面でまん丸に見える円のパス（1枚の紙にいくつも並べるとき。右回り） */
const disc = (x: number, y: number, r: number) => `M${r2(x - r)} ${y} A${r} ${r2(r * ROUND)} 0 1 1 ${r2(x + r)} ${y} A${r} ${r2(r * ROUND)} 0 1 1 ${r2(x - r)} ${y} Z`;
/**
 * 影を落とす紙の、ふちの線（同じ色）の太さの下限。影は塗りと線に別々に濃さが付く（paper.ts）ので、影のふちの線の幅だけは濃く、その内はうすい。
 *   紙にふちの線が無い・細いと、うすい所が紙のふちのすぐ下に出て、濃い線がはなれて1本引いてあるように見える
 */
const EDGE = 0.9;
/** だ円の紙（外の大きさ rx × ry は、ふちの線をふくむ） */
const disk = (x: number, y: number, rx: number, ry: number, f: string, w = EDGE) => ({ ...oval(x, y, r2(rx - w / 2), r2(ry - w / 2), f), s: f, w });
/** 画面でまん丸に見える紙 */
const bead = (x: number, y: number, r: number, f: string) => disk(x, y, r, r * ROUND, f);
/** 天ボタン: 布でくるんだ平たい丸。山の輪郭から少しだけ出る */
const button = (y: number, f: string) => disk(50, y, 2.5, 1, f);
/**
 * つば（前へ張り出す1枚の板）: 付け根は、山のすその角 (x, y) からまん中へ up だけ上がる弧。先は、同じ角からまん中へ down だけ下がる弧。
 *   両はしは、山のすその角でとがって終わる（丸い玉・山の外へのはみ出しを作らない）。山の下へ出る部分が主役で、まん中がいちばん深い
 */
const visor = (x: number, y: number, up: number, down: number) =>
  sym(`M50 ${r2(y - up)} C${r2(50 + (x - 50) * 0.46)} ${r2(y - up)} ${r2(50 + (x - 50) * 0.8)} ${r2(y - up * 0.5)} ${x} ${y} C${r2(50 + (x - 50) * 0.86)} ${r2(y + down * 0.62)} ${r2(50 + (x - 50) * 0.5)} ${r2(y + down)} 50 ${r2(y + down)}`);
/**
 * 学生帽のつばのつや: エナメルのつばの、下のふちに沿う細い三日月（両はしはつばの角の手前で細く消える）。
 *   黒いつばと黒い前髪のさかいが消えると、つばの片がわがたれ下がった・とけたように見える。つばの下のふちを、どの髪色・どの前髪でも左右同じ1本の弧で見せる
 */
const VISOR_GLOSS = sym('M50 42.9 C62.4 42.9 71 41.2 75.4 38.5 C71 40.3 62.4 41.7 50 41.7');
/** 山の縫い目: てっぺんからすそへ、まん中と左右に1本ずつ（x = 右の縫い目の下のはし・y = 下のはしの高さ・mid = まん中の線の下のはし） */
const seams = (top: number, x: number, y: number, mid: number) => {
  const side = `M50 ${top} C${r2(50 + (x - 50) * 0.55)} ${r2(top + 2.6)} ${r2(x - 1.6)} ${r2(top + (y - top) * 0.5)} ${x} ${y}`;
  return `M50 ${top} V${mid} ${side} ${flip(side)}`;
};
/** 両はし (±x, y) からまん中 (50, y + sag) へ下がる、開いた弧（山の編み目） */
const flipBoth = (x: number, y: number, sag: number) => `M${r2(100 - x)} ${y} Q${r2(50 - (x - 50) * 0.5)} ${r2(y + sag)} 50 ${r2(y + sag)} Q${r2(50 + (x - 50) * 0.5)} ${r2(y + sag)} ${x} ${y}`;
/** うしろ向きキャップのあき（半円の穴。down = 下げる量）。山の紙と逆回りの輪であける（同じ回りだと穴にならない） */
const hole = (down: number) => {
  const [low, top, side] = [r2(35.2 + down), r2(29.4 + down), r2(31.6 + down)];
  return `M41.6 ${low} Q50 ${r2(low + 1.8)} 58.4 ${low} C58.2 ${side} 54.8 ${top} 50 ${top} C45.2 ${top} 41.8 ${side} 41.6 ${low} Z`;
};
/** 印（縫い目・編み目・筋）: 影の無い、下の紙に付いた細い線。半透明にしない */
const mark = (d: string, s: string, w: number) => flat(line(d, s, w));
/** 点 (cx, cy) のまわりに、画面で deg 度（右回り）回したパス（絶対座標の M L C Q Z だけ） */
const turned = (d: string, cx: number, cy: number, deg: number) => {
  const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a: string, b: string) => {
    const [dx, dy] = [Number(a) - cx, (Number(b) - cy) / ROUND];
    return `${r2(cx + dx * cos - dy * sin)} ${r2(cy + (dx * sin + dy * cos) * ROUND)}`;
  });
};

/**
 * ニット帽の折り返し: 弧の深さ（まん中は、角よりこれだけ低い）・角の高さ（上・下）・うね（たての線）の位置。
 *   深さは、まん中の幅 8 の間でも高さが 0.03 より変わる大きさにする（半幅 30 では 1.8 以上）。
 *   はしは、頭の丸みに沿ってふくらみ、上下ですぼまる（まっすぐ立てると、箱・ギプスに見える）。山との段差は布1枚ぶん
 *   うねは上のはしから下のはしまで通し、はしへ行くほどつめる（円筒を正面から見た並び）
 */
const CUFF_SAG = 2.2;
const [CUFF_TOP, CUFF_BOTTOM] = [29.8, 40];
const CUFF_HALF = 30.6;
const cuffDy = (x: number) => r2(CUFF_SAG * (1 - ((x - 50) / CUFF_HALF) ** 2));
const RIBS = [-66, -53, -41, -30, -19.5, -9.6, 0, 9.6, 19.5, 30, 41, 53, 66].map((deg) => r2(50 + 31.6 * Math.sin((deg * Math.PI) / 180)));
/** 麦わら帽子の編み目の弧の右のはし（高さ 17.6・22.6 での、山の輪郭の外の線の中） */
const STRAW_X = [75.2, 78.3] as const;
/**
 * ポンポン: 毛糸の玉。ふちの房は [向き（度）・先の半径（ふちの線をふくむ）] が1つずつちがう（同じ波を等間隔に並べると、びんの王冠・クッキーに見える）。中に毛糸の短い線を入れる
 */
const POM_Y = 15.7;
const pomAt = (r: number, deg: number) => `${r2(50 + r * Math.sin((deg * Math.PI) / 180))} ${r2(POM_Y - r * ROUND * Math.cos((deg * Math.PI) / 180))}`;
const TUFTS: readonly (readonly [number, number])[] = [[0, 5.7], [21, 5.4], [36, 5.8], [61, 5.5], [79, 5.9], [104, 5.5], [118, 5.8], [146, 5.6], [163, 5.9], [181, 5.5], [207, 5.8], [222, 5.4], [249, 5.9], [268, 5.6], [283, 5.8], [308, 5.5], [334, 5.9]];
const POM = `M${pomAt(4.5, -13)} ${TUFTS.map(([deg, r], i) => {
  const next = i + 1 < TUFTS.length ? TUFTS[i + 1][0] : 360;
  return `Q${pomAt(r - 0.4, deg - 7)} ${pomAt(r - 0.4, deg)} Q${pomAt(r - 0.4, deg + 6)} ${pomAt(4.3 + (i % 3) * 0.15, (deg + next) / 2)}`;
}).join(' ')} Z`;
/** 毛糸の筋: 短い線を、ふちの近くにばらばらの向き・長さで（まん中までのばすと雪の結晶・花に見える） */
const YARN = [[-8, 3, 4.5], [33, 2.2, 3.6], [70, 3.2, 4.6], [101, 1.8, 3.2], [139, 3, 4.6], [172, 2.2, 3.7], [213, 3.1, 4.6], [246, 1.6, 3], [277, 3.2, 4.5], [318, 2.4, 3.9]].map(([deg, a, b], i) => `M${pomAt(a, deg)} L${pomAt(b, deg + (i % 2 ? 9 : -5))}`).join(' ');
/** 花びら5枚をつないだ1枚の紙（まん中 (28, 31)。ふちの線 EDGE の分小さい）と、花びらのさかいの切れ目 */
const petal = (r: number, deg: number): [number, number] => [28 + r * Math.sin((deg * Math.PI) / 180), 31 - r * ROUND * Math.cos((deg * Math.PI) / 180)];
const PETALS = [0, 72, 144, 216, 288].map((deg) => disc(r2(petal(3.7, deg)[0]), r2(petal(3.7, deg)[1]), 2.7)).join(' ') + ` ${disc(28, 31, 3)}`;
const PETAL_CUTS = [36, 108, 180, 252, 324].map((deg) => `M28 31 L${petal(4.6, deg).map(r2).join(' ')}`).join(' ');
/** 校章: 桜の形を、帯にかかる高さに置く。花びらは根もとまで太く、となりとくっつく（根もとが細い・間の切れこみが深いと、クローバー・手裏剣に見える）。先に小さな切れこみ。さかいは細い線で見せる */
const crestAt = (r: number, deg: number) => `${r2(50 + r * Math.sin((deg * Math.PI) / 180))} ${r2(28 - r * ROUND * Math.cos((deg * Math.PI) / 180))}`;
const CREST = `M${crestAt(2.9, -36)} ${[0, 72, 144, 216, 288].map((a) => `C${crestAt(3.9, a - 33)} ${crestAt(4.5, a - 22)} ${crestAt(4.5, a - 13)} L${crestAt(3.4, a)} L${crestAt(4.5, a + 13)} C${crestAt(4.5, a + 22)} ${crestAt(3.9, a + 33)} ${crestAt(2.9, a + 36)}`).join(' ')} Z`;
const CREST_CUTS = [36, 108, 180, 252, 324].map((deg) => `M${crestAt(0.9, deg)} L${crestAt(3.1, deg)}`).join(' ');

/** ヘアバンドの結び目の耳（右）としわ */
const KNOT_EAR = 'M51 24.6 C52.6 20.4 56.4 15.8 61 13 Q64.8 15.2 66.4 19.4 C62.4 22.4 57 25 51 24.6 Z';
const KNOT_FOLD = 'M53.4 23 Q56.4 19.6 59.6 17.6 M54 23.8 Q57.6 22.6 60.6 20.8';
/** 低いツーブロック（lowFront）の帯に、ヘアバンドの結び目を下げて合わせる量。これより上だと、耳の外の角の下に背景がのぞく */
const LOW_KNOT = 4.2;
/** 髪の無い頭にじかにのせるとき、つばの無い帽子の下のふちをこれだけ深くする（帽子の座標。てっぺんはそのまま）。全体を下げるだけだと、頭のてっぺんが帽子の上に出る。
 *  これより深くすると、目をいちばん上にした顔でめがねがかくれる */
const BARE_DEEP = 3.5;

/**
 * 帽子の色から、つば・帯・縫い目の色を作る（t = 濃くする割合）。
 *   黒・紺のような濃い布は、INK を混ぜても山と同じ色に見えて、つばと山のさかいが消える（1つの丸いかたまり＝ヘルメットに見える）。濃い布だけは、明るい側へ同じ考えでずらす
 */
const DEEP_CLOTH = 80;
const shadeOf = (c: string) => {
  const [red, green, blue] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const deep = red * 0.3 + green * 0.59 + blue * 0.11 < DEEP_CLOTH;
  return (t: number) => (deep ? mix(c, WHITE, t * 0.7) : mix(c, INK, t));
};

/** 帯のはし（帽子の座標）: y = はしがある高さ（上・下）・x = はし（左・右）・knot = 右のはしを結び目がかくす（左だけを髪のふちに合わせる。結び目・たれは動かさない）。帯の形を変えたら、ここも直す（tests/pattern-seat.test.mjs が形と比べる） */
export const BAND_ENDS: Readonly<Record<number, { y: readonly [number, number]; x: readonly [number, number]; knot?: true }>> = {
  7: { y: [36.9, 38.9], x: [20.3, 79.7] },
  12: { y: [38.4, 44.3], x: [19.7, 80], knot: true },
  19: { y: [38.9, 40.9], x: [20.08, 79.92] },
};

/** はちまきの帯のまん中の線（帽子の座標）: 両はし (50 ± half, y)・まん中の曲げの点の高さ mid。hatUnder.ts が、ここで髪を帯の上と下に分ける */
export const HACHIMAKI = { half: 29.6, y: 41.3, mid: 36.2 } as const;
/** はちまきの帯: まん中の線から、上へ・下へ同じだけ広げる（下のふちが少し広い）。両はしは丸く */
const hachimakiBand = (() => {
  const { half, y, mid } = HACHIMAKI;
  const at = (side: 1 | -1, out: number) => r2(50 + side * (half + out));
  return `M${at(-1, -0.35)} ${r2(y - 2.55)} Q50 ${r2(mid - 2.45)} ${at(1, -0.35)} ${r2(y - 2.55)} Q${at(1, 0.65)} ${r2(y + 0.1)} ${at(1, 0.25)} ${r2(y + 2.55)} Q50 ${r2(mid + 2.45)} ${at(-1, 0.25)} ${r2(y + 2.55)} Q${at(-1, 0.65)} ${r2(y + 0.1)} ${at(-1, -0.35)} ${r2(y - 2.55)} Z`;
})();
/** 王冠の寸法（帽子の座標）: 下の角のまん中からの距離・下の角の高さ・山の間の谷の高さ。hatUnder.ts が、王冠の中に残す髪をここから決める */
export const TIARA = { half: 22.4, foot: 26.2, dip: 19 } as const;

export function hat(kind: number, c: string): { behind: Shape[]; front: Shape[]; hatY: number | null; hemX?: number; bareLift?: number; bareFront?: Shape[]; lowFront?: Shape[]; holeFill?: string; bareHoleFill?: string; overEars?: true; inner?: number } {
  const shade = shadeOf(c);
  const dark = shade(0.2);
  const lite = mix(c, WHITE, 0.22);
  const seam = shade(0.16);
  switch (kind) {
    case 1:
      return {
        behind: [],
        front: [
          soft(sym(`M50 12.8 C68 12.8 80.8 23.5 80.8 37.4 ${hem(80.8, 37.4, 1.2)}`), c),
          mark(seams(13, 67.6, 36, 35), seam, 0.7),
          soft(visor(80.8, 37.6, 3.4, 7.4), dark),
          button(12.5, dark),
        ],
        // 髪を切る高さは、すその角（37.4。頭の座標で 36.64）より上（下にすると、すそと髪の間にすき間があく）
        hatY: 36.6,
        bareLift: 0.8,
        hemX: 80.8,
      };
    case 2:
    case 3: {
      // ポンポンの分だけ、山を低くする（ポンポンがアイコンの枠の上で切れない）
      const top = kind === 3 ? 15.2 : 11.5;
      const arch = `M53 ${r2(top + 0.6)} C64.6 ${r2(top + 1.8)} 74 ${r2(top + 9.4)} 75.4 31`;
      return {
        behind: [],
        front: [
          soft(sym(`M50 ${top} C69 ${top} 80.4 ${r2(top + 11.5)} 80.4 37 L50 37`), c),
          mark(`${seams(r2(top + 0.6), 63.6, 31, 31)} ${arch} ${flip(arch)}`, seam, 0.8),
          soft(sym(`${rim(80.6, CUFF_TOP, CUFF_SAG)} C81.9 ${r2(CUFF_TOP + 2.4)} 81.9 ${r2(CUFF_BOTTOM - 2.4)} 80.6 ${CUFF_BOTTOM} ${hem(80.6, CUFF_BOTTOM, CUFF_SAG)}`), lite),
          mark(RIBS.map((x) => `M${x} ${r2(CUFF_TOP + cuffDy(x))} V${r2(CUFF_BOTTOM + cuffDy(x))}`).join(' '), mix(lite, c, 0.6), 0.9),
          ...(kind === 3 ? [soft(POM, mix(c, WHITE, 0.62), EDGE), mark(YARN, mix(c, WHITE, 0.44), 0.5)] : []),
        ],
        hatY: 38,
        hemX: 81.6,
      };
    }
    case 4:
      return {
        behind: [],
        front: [
          // つばは、山のすその角から一続きにななめ下へ広がり、先は丸く回りこむ（山の横に水平の段・とがった先を作らない）
          soft(sym(`M50 32 L77.4 31.6 C79.6 34.8 83.4 38 87 40.2 C88.6 41.3 88 42.8 86 42.8 ${hem(86, 42.8, 2.8)}`), dark),
          mark(`${flipBoth(80.6, 36.6, 3)} ${flipBoth(83.6, 39.4, 2.6)}`, shade(0.34), 0.6),
          soft(sym(`M50 12.6 C64 12.6 74 16.4 75.6 25 L78 33.6 ${hem(78, 33.6, 2)}`), c),
        ],
        hatY: 36,
        bareLift: 1.4,
        // つばは、髪を切る高さ（帽子の座標 36.8）で 82 まで。それより横へ広い髪（アフロ）は、丸く収める。収める弧の基準の位置は、つばのはしより 2 内（つばの紙の下）:
        // つばのはしから始めると、弧とつばの間に髪が細くのぞく（かぶり物のふちの点・すじ）
        hemX: 80,
      };
    case 5:
      return {
        behind: [],
        front: [
          disk(50, 36, 46, 8.2, STRAW, 1.2),
          mark('M8 36 A42 6.8 0 0 0 92 36 A42 6.8 0 0 0 8 36 Z M12.4 36 A37.6 5.4 0 0 0 87.6 36 A37.6 5.4 0 0 0 12.4 36 Z', mix(STRAW, INK, 0.14), 0.6),
          soft(sym(`M50 11.6 C66 11.6 77 15 78.4 24 L79.8 34 ${hem(79.8, 34, 4)}`), mix(STRAW, WHITE, 0.25)),
          // 編み目は山を一周する輪: 弧の両はしは山の輪郭（外の線の中）まで届く
          mark(`${flipBoth(STRAW_X[0], 17.6, 3)} ${flipBoth(STRAW_X[1], 22.6, 3.6)}`, mix(STRAW, INK, 0.1), 0.6),
          soft(sym(`${rim(79, 28.4, 4)} L79.8 34 ${hem(79.8, 34, 4)}`), c),
        ],
        hatY: 35,
      };
    case 6: {
      // かぶり口（頭の丸みに沿う細い帯）の上に、右へ垂れるふくらみ。ふくらみの下の辺は、左のはしから右の垂れの先まで1本のなめらかな線（折れ目・段を作らない）。low = 下のふちを下げる量
      const beret = (low: number) => [
        soft(sym(`M50 28 L79.4 31 L79.6 ${r2(35.4 + low)} ${hem(79.6, r2(35.4 + low), 2.8)}`), dark),
        soft(`M19 ${r2(31.7 + low * 0.8)} C15.6 21 30 12.4 49 12.4 C70.4 12.4 89.4 19 89.2 ${r2(31 + low * 0.7)} C89.1 ${r2(36.6 + low)} 84.6 ${r2(38.4 + low)} 78 ${r2(37.7 + low)} C61.4 ${r2(35.94 + low)} 40 ${r2(37 + low)} 25 ${r2(34.4 + low)} C21.4 ${r2(33.78 + low)} 19.6 ${r2(33.6 + low * 0.9)} 19 ${r2(31.7 + low * 0.8)} Z`, c),
        line('M51.6 13 L52.3 11.4', c, 2),
      ];
      return {
        behind: [],
        front: beret(0),
        bareFront: beret(BARE_DEEP),
        hatY: 30,
        // ベレー帽は左右で幅がちがう。せまいほう（左）の、髪を切る高さでのはし
        hemX: 80.4,
        bareLift: -1.5,
      };
    }
    case 7:
      // カチューシャ: 頭のてっぺんを太く通り、左右は輪郭をななめに横切って奥へ回る（先を髪の上で細くして止めると、髪の上に置いた棒に見える）。
      //   輪郭に出てからの外の線は、頭（髪）の輪郭そのもの（はみ出しは 0 → 0.2 となめらかに。上の線の先で急に外へ出すと、頭の左右の肩にかどが付く）
      return {
        behind: [],
        front: [soft(sym('M50 20 C61.6 20 70.4 23.8 76.31 30.13 C77.86 32.74 78.89 35.63 79.4 38.61 C72.8 29.8 63.4 24 50 24'), c, 0.6)],
        // 髪の無い頭: 帯の上にも頭の丸みが見える高さ（頭のてっぺんよりずっと下）を通す。下のふちは坊主・ソフトモヒカンの生えぎわのまん中をかくす高さ（髪が帯の下に細い線でのぞかない）。
        //   同じ色の細い紙を上のふちに1枚重ねる（布の折り返し）。帯の色が肌に近いと（白い帯 × 明るい肌）、見えるのは紙の影だけ。1枚だと影が下のふちの1本だけで、額の線に見える。2枚だと影が帯の上と下に出て、その間が帯に見える
        bareFront: [
          soft(sym('M50 25.4 C61.62 25.4 70.66 30.15 75.83 33.59 C77.19 36.45 78.28 39.5 78.7 42.63 C72.1 35.36 62.91 30.1 50 30.1'), c, EDGE),
          soft(sym('M50 25.4 C61.62 25.4 70.66 30.15 75.83 33.59 C76.18 34.34 76.55 35.07 76.84 35.84 C70.67 30.25 62.08 26.2 50 26.2'), c, EDGE),
        ],
        lowFront: [soft(sym('M50 24.4 C61 24.4 70.6 26.6 75.4 30.2 C77.6 32.2 78.95 35.2 79.4 38.61 C73.6 31.6 63.6 28.4 50 28.4'), c, 0.6)],
        hatY: null,
      };
    case 8: {
      // リボン: 頭の右上の面に沿って右下がりにかたむけ、結び目は髪の上にのせる。
      //   たれの上の辺は輪の下へもぐる・結び目は輪のつけ根をかくす大きさ（輪・たれ・結び目の間に細いすき間があくと、下の髪が点・すじでのぞく）
      const lay = (d: string) => turned(d, 66, 22.4, 27);
      const [loop, tail, fold] = ['M66 22.4 C61.5 16.2 54.8 15 53.6 19.6 C53 24.6 59.6 27 66 22.4 Z', 'M66 22.4 L60.6 23.9 L58.6 29.4 L61.4 29.6 L62.8 31.2 L67.4 23.4 Z', 'M64 21.6 L58.4 19.6 M64 23 L58.6 22.8'];
      const both = (d: string) => `${d} ${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, y: string) => `${r2(132 - Number(x))} ${y}`)}`;
      return {
        behind: [],
        front: [soft(lay(both(tail)), dark, 0.8), soft(lay(both(loop)), c), mark(lay(both(fold)), dark, 0.7), bead(66, 22.4, 2.9, dark)],
        hatY: null,
      };
    }
    case 9:
      // ヘアピン: 毛の流れ（右下がり）を横切ってはさむ。2本とも先まで髪の中におさめる（先が輪郭の外へ出ると、上に置いた棒に見える）
      return { behind: [], front: [line('M64.4 31.1 L70.8 26.9 M67.2 33.7 L73.6 29.5', c, 2)], hatY: null };
    case 10:
      return {
        behind: [],
        front: [soft(PETALS, c, EDGE), mark(PETAL_CUTS, dark, 0.7), bead(28, 31, 2.1, '#F2C94C')],
        hatY: null,
      };
    case 11: {
      // バンド: 外の線はてっぺんから耳当てまで1本の弧。てっぺんのパッドの厚みは内側だけに付ける（外へふくらませると、パッドの両はしで輪郭が折れる）
      // パッドの布: バンドと同じ外の線で、両はしはバンドの上で細くなって消える。影は付けない（細い先の下に影がたまる。厚みの影はバンドの紙が落とす）
      const band = (top: number, arch: string, foot: string, wrap: string) => [soft(sym(`M50 ${top} C${arch} ${foot}`), c, EDGE), flat(soft(sym(`M50 ${top} C${arch} ${wrap}`), dark, EDGE))];
      // 頭側のやわらかいクッションは耳をおおってほおに少し重なり、外側のカバーは丸い
      const cups = (cushion: string, cover: string) => [soft([cushion, flip(cushion)].join(' '), lite), soft([cover, flip(cover)].join(' '), dark)];
      const bareCups = cups('M75.6 53 C75.6 47.6 77.4 45 79.8 45 H83.2 V61 H79.8 C77.4 61 75.6 58.4 75.6 53 Z', 'M78.9 43.4 C84.5 43.4 87.1 47.6 87.1 53 C87.1 58.4 84.5 62.6 78.9 62.6 Z');
      return {
        behind: [],
        // 髪のある頭: 頭の横の髪（オールバックなど、横へ張る髪）をバンドの外へ出さない広さ
        front: [...band(13.9, '58.4 13.9 67.35 16.16 73.27 22.46', 'C80.24 29.76 81.6 40.43 80.8 50 L78.8 50 C79.55 40.87 78.37 30.7 71.83 23.84 C66.6 18.36 57.8 17.7 50 17.7', 'C67 18.9 58.7 17.7 50 17.7'), ...cups('M71.2 53 C71.2 47 72.6 45 75.6 45 H80 V61 H75.6 C72.6 61 71.2 59 71.2 53 Z', 'M77.8 43.4 C83.4 43.4 86 47.6 86 53 C86 58.4 83.4 62.6 77.8 62.6 Z')],
        // 髪の無い頭では全体が0.856倍に縮む。クッションはその分（3.2）外へ置く: 同じ位置だと、内のはしがめがねの外のふちにかかる
        //   カバーはクッションに深く重ね（外へ 1.1 だけ）、バンドの足もと（79.2〜82）がカバーの中へ下りるようにする（クッションの上に下りると、カバーが横にくっついてぶら下がって見える）
        // 低いツーブロック: バンドが髪のてっぺんから横まで外から沿う（髪の中へ深く入らない）。耳当ては髪の無い頭と同じ
        lowFront: [...band(11.5, '59.9 11.5 71.6 15.7 76.2 20.1', 'C80.7 24.3 81.6 26 81.6 50 L78.6 50 C79.1 26.3 78.4 24.5 74.2 21.2 C70.4 18.3 62.5 14.85 50 14.85', 'C70 16.6 61.5 14.85 50 14.85'), ...bareCups],
        bareFront: [...band(14.6, '58.26 14.6 66.41 17.82 72.1 23.86', 'C78.76 30.81 81.55 40.53 81.6 50 L79.6 50 C79.56 41.07 76.96 31.82 70.65 25.24 C65.5 19.9 57.6 18 50 18', 'C66.2 19.8 58.6 18 50 18'), ...bareCups],
        hatY: null,
        overEars: true,
      };
    }
    case 12:
      // はちまき: 帯は頭（髪）の輪郭まで届いて奥へ回りこむ。右の結び目が帯のはしにかぶさり、そこから細長いたれが2本、間をあけて下がる。先は枠の右はしから 5 以上内側（丸い切り抜きでも欠けない）
      return {
        behind: [],
        front: [
          soft('M81 38.8 C88 39.2 92.2 42.8 94.3 49.6 L91 51.4 C88.8 46.6 85.8 43.8 80.8 42.6 Z M80 41 L83.8 41.6 C86.4 46.6 87.6 52.4 88 59.6 L84.4 60.2 C83.8 54 82.2 48.8 79 44.6 Z', c),
          soft(hachimakiBand, c, EDGE),
          soft('M79.2 37.6 C81.6 36.6 84.2 37.4 84.8 39.4 C85.4 41.8 84.6 44.4 82.6 45 C80.4 45.6 78.4 44.8 78 42.6 C77.6 40.6 77.8 38.4 79.2 37.6 Z', c, EDGE),
          mark('M80.4 39.6 Q82.2 41 82 43.4', dark, 0.6),
        ],
        hatY: null,
      };
    case 13:
      return {
        behind: [],
        front: [
          // 天は平たく、帯より左右に張り出す
          soft(sym(`M50 15.6 C64 15.6 77.4 17 82.4 20.4 C83.4 23.4 81 27.6 79.2 30 ${hem(79.2, 30, 1.9)}`), c),
          soft(sym(`${rim(79.2, 29.4, 1.9)} L79.2 35.8 ${hem(79.2, 35.8, 0.8)}`), dark),
          soft(visor(79.2, 36, 2, 7.4), INK),
          flat(fill(VISOR_GLOSS, mix(INK, WHITE, 0.5))),
          // あごひもと、両はしのボタン
          mark(`M50 33.6 Q65 33.6 78.4 35.2 M50 33.6 Q35 33.6 21.6 35.2`, GOLD, 1),
          flat(fill(`${disc(78.4, 35.2, 1.3)} ${disc(21.6, 35.2, 1.3)}`, GOLD)),
          soft(CREST, GOLD, EDGE),
          mark(CREST_CUTS, mix(GOLD, INK, 0.3), 0.6),
        ],
        hatY: 35,
        hemX: 79.8,
      };
    case 14: {
      // 角帽: 頭の入る山（low = 下のふちを下げる量）の上に、ひし形の板と房
      const cap = (low: number) => soft(sym(`M50 22 L74 22 C77.6 26 79.6 ${r2(31.4 + low * 0.5)} 79.8 ${r2(36.8 + low)} ${hem(79.8, r2(36.8 + low), 2)}`), dark);
      const board = [
        soft('M50 11.4 L88 20.2 L50 29 L12 20.2 Z', c),
        line('M50 20.2 L82 23 V26.6', GOLD, 1.2),
        // 房: 結び目の下へ広がる糸の束
        soft('M81 26.8 L83 26.8 L84.4 32.8 Q82 33.8 79.6 32.8 Z', GOLD, EDGE),
        mark('M81.4 29.2 L80.9 32.8 M82.6 29.2 L83.1 32.8', mix(GOLD, INK, 0.3), 0.5),
      ];
      return {
        behind: [],
        front: [cap(0), ...board],
        bareFront: [cap(BARE_DEEP), ...board],
        hatY: 35,
        hemX: 80,
        bareLift: -1.5,
      };
    }
    case 15:
      // 王冠: 頭のてっぺんにのる輪。すその角は頭の輪郭の上・谷は頭のてっぺんより上（山の間から頭を見せない）。奥のふちをこい色で見せる（front のいちばん奥の1枚）
      return {
        behind: [],
        front: [
          soft(sym('M50 13.8 C60 13.8 69 15 72.6 17.4 L71 23 L50 23'), mix(GOLD, INK, 0.3)),
          soft(sym(`M50 12.8 L56.8 ${TIARA.dip} L63 13.4 L67.6 ${TIARA.dip} L74.4 15 L${50 + TIARA.half} ${TIARA.foot} ${hem(50 + TIARA.half, TIARA.foot, 3.2)}`), GOLD),
          mark('M50 26.9 Q61.2 26.9 72.6 23.7 M50 26.9 Q38.8 26.9 27.4 23.7', mix(GOLD, INK, 0.2), 0.8),
          soft([[50, 12.4], [63.2, 13], [36.8, 13], [74.8, 14.6], [25.2, 14.6]].map(([x, y]) => disc(x, y, 1.2)).join(' '), GOLD, EDGE),
          flat(fill([[50, 22.9, 2], [61.2, 22.3, 1.4], [38.8, 22.3, 1.4]].map(([x, y, r]) => disc(x, y, r)).join(' '), c)),
        ],
        inner: 1,
        hatY: null,
      };
    case 16:
      // 中折れハット: つばは上から見ただ円。山はまん中が浅くくぼみ、前の左右に指でつまんだくぼみ。すそに帯
      return {
        behind: [],
        front: [
          disk(50, 36, 45, 7.8, shade(0.1), 1.2),
          soft(sym(`M50 13.2 C53.4 13.2 56 12 62 11.8 C71 11.6 77 15 78 22 L79.8 34 ${hem(79.8, 34, 3.6)}`), c),
          mark('M59 16.4 C62.6 18.4 65 21.4 66 25 M41 16.4 C37.4 18.4 35 21.4 34 25', seam, 0.9),
          soft(sym(`${rim(79, 28.4, 3.6)} L79.8 34 ${hem(79.8, 34, 3.6)}`), shade(0.42)),
        ],
        hatY: 35,
      };
    case 17:
      // キャスケット: ふくらんだ山が、つばの付け根にかぶさる（つばは山の下から出る。つばの上の角を見せない）
      return {
        behind: [],
        front: [
          soft(visor(78.6, 35.8, 3, 8.4), dark),
          soft(sym(`M50 12.6 C66 12.2 84.6 17.6 84.8 28.4 C84.8 32.6 82 35.6 78.2 36.2 C70 34.6 60 33.8 50 33.8`), c),
          mark(`${seams(13.2, 65, 33.6, 33.4)} M50 13.2 C66 15 76.6 24 76.8 35.2 M50 13.2 C34 15 23.4 24 23.2 35.2`, seam, 0.7),
          button(12.4, dark),
        ],
        // 山が帯より外へふくらむ帽子: 髪を切るのは、山のいちばん広い所（84.8・高さ 28.4）のすぐ下（帽子の座標で高さ 30.5 = 頭の座標で 29.3）から。すその角（77.8）で切ると、山の下にすき間があく
        hatY: 29.3,
        hemX: 84.8,
      };
    case 18: {
      // うしろ向きキャップ: つばは頭のうしろ。前は、山と、サイズを合わせるあき（半円の穴）。穴の下は、帽子のふちと一続きのベルト。low = 下のふちを下げる量・x = すその角
      const cap = (low: number, x: number) => [
        soft(`${sym(`M50 12.8 C69 12.8 80.8 21.6 ${x} ${r2(36.4 + low)} ${hem(x, r2(36.4 + low), 2.2)}`)} ${hole(low)}`, c),
        mark(`${seams(13, 67.6, r2(37.4 + low), r2(27 + low))} ${hole(low)}`, seam, 0.7),
        button(12.5, dark),
      ];
      return {
        behind: [],
        front: cap(0, 80.8),
        // 髪の無い頭では、すその角を頭の輪郭へ寄せる（とがった角が頭の外へ出ない）
        bareFront: cap(BARE_DEEP, 80),
        // 穴の中は髪の色の1枚でうめる（分け目の間の肌・毛束の線・影がのぞくと、三角の印・テントに見える）。draw.ts が髪の色で、帽子の紙のすぐ下に敷く（ふちの影だけが落ちる）。帽子の座標
        holeFill: 'M39.8 28.6 H60.2 V36.2 Q50 38.2 39.8 36.2 Z',
        bareHoleFill: `M39.8 ${r2(28.6 + BARE_DEEP)} H60.2 V${r2(36.2 + BARE_DEEP)} Q50 ${r2(38.2 + BARE_DEEP)} 39.8 ${r2(36.2 + BARE_DEEP)} Z`,
        // 髪を切る高さは、あきの上のはし（29.4。頭の座標で 28.2 より下）より上（すその角で切ると、あきの中がいつも肌だけになり、前髪が途中で切れて見える）。hemX は、その高さでの山のはし
        hatY: 28.2,
        hemX: 79.8,
        bareLift: -2,
      };
    }
    case 19: {
      // ヘアバンド: 頭を同じくらいの幅でひと回りする太い布。左右は輪郭をななめに横切って奥へ回る（先をとがらせて髪の上で止めない）。
      //   上の結び目の耳は、根もとがしぼられ、先は角ばって左右へ開き、しわが入る（細長いだ円だと、うさぎの耳・双葉の芽に見える）
      const knot = [
        soft([KNOT_EAR, flip(KNOT_EAR)].join(' '), c),
        mark([KNOT_FOLD, flip(KNOT_FOLD)].join(' '), dark, 0.7),
        // 結び目は帯をぐるっと巻く: 上下の辺は帯の幅（20.6〜28）より外（内だと、角の所で帯が明るいふち取りに見える）
        soft('M46.8 20.5 Q50 19.5 53.2 20.5 Q54.2 24.3 53.2 28.1 Q50 29.1 46.8 28.1 Q45.8 24.3 46.8 20.5 Z', dark, EDGE),
      ];
      return {
        behind: [],
        front: [soft(sym('M50 20.6 C61.4 20.6 70.2 23.8 76.08 29.74 C78.1 33.02 79.29 36.78 79.62 40.61 C72.8 32.6 63.8 28 50 28'), c, 0.6), ...knot],
        lowFront: [soft(sym('M50 24.4 C61 24.4 70.6 26.4 75.6 30.2 C78 32.2 79.45 36 79.55 40.61 C73.6 34.6 63.8 31.6 50 31.6'), c, 0.6), ...knot.map((s) => lower(s, LOW_KNOT))],
        bareFront: [soft(sym('M50 20.7 C60.4 20.7 68.4 23.9 73.79 29.79 C76.04 33.04 77.63 36.76 78.49 40.5 C71.3 32.5 63 27.9 50 27.9'), c, EDGE), ...knot],
        hatY: null,
      };
    }
    default:
      return { behind: [], front: [], hatY: null };
  }
}
