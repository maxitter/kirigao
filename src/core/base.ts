/**
 * 役割: 似顔絵の土台（輪郭・耳・首・肩）の形（純粋なデータ）。
 *   頭の上半分（y=22〜48・幅 25〜75）はどの輪郭でも同じなので、髪型と輪郭は自由に組み合わせられる。
 *   頭まわり（輪郭・耳・目鼻・髪・帽子・めがね・ひげ）は「頭の座標」で描き、置くときに HEAD_T で縦長のたまご形に写す。首・肩・服は枠の座標でそのまま描く。
 * 入出力: headPath(shape) → 輪郭のパス / chinY(shape) / jawY(shape, dx) → 輪郭の下のふちの高さ（頭の座標。中心から dx だけ横の所。輪郭のはばの外は -Infinity）/ SHAPE_NAMES / ears(kind, skin, shade) / neck(skin) / shoulders(neckline) → 肩の紙のパス
 *   HEAD_T（頭の座標 → 枠の座標の transform）/ hx(x)・hy(y)（同じ写し方を数で）・headY(y)（hy の逆）/ HEAD_SX・HEAD_SY
 *   NECK_X（首の右はし）/ COLLAR（えりの付け根。右）
 */
import { fill, lowerPath, oval, pathPoints, sym, type Shape } from './geom.ts';

// ---- 頭の縦横比（頭の座標 → 枠の座標）。頭の座標のあご (50, 76) を、枠の (50, 74.5) に置く ----
export const HEAD_SX = 0.93;
export const HEAD_SY = 1.1;
const HEAD_DX = 50 * (1 - HEAD_SX);
const HEAD_DY = 74.5 - 76 * HEAD_SY;
const r2 = (v: number) => Math.round(v * 100) / 100;
export const HEAD_T = `translate(${r2(HEAD_DX)} ${r2(HEAD_DY)}) scale(${HEAD_SX} ${HEAD_SY})`;
export const hx = (x: number) => r2(x * HEAD_SX + HEAD_DX);
export const hy = (y: number) => r2(y * HEAD_SY + HEAD_DY);
/** hy の逆（枠の座標の高さ → 頭の座標） */
export const headY = (y: number) => (y - HEAD_DY) / HEAD_SY;

/**
 * 輪郭の下半分（右の (75, 48) からあごの中心まで）。[パス, あごの y]
 *   形の決まり（shape.test.mjs）: 最初の制御点の x は 75（耳の上で折れない）・耳の下のはしまでは幅を保つ（耳とほおの間にすき間をあけない）・あごの先は口の幅くらいの丸み・いちばん広い所は x 77 まで
 *   線の性質: 角とまっすぐな辺はしかく・ベース型だけ。ほかの8種は1本のなめらかな線で、外へ開く向きは 4 度まで（こめかみで折れない）
 *   見分けは「いちばん広い所の高さ・あごの長さ・すぼまる速さ」で付ける: まんまるは耳の高さであごが短い・ふっくらは耳の下・しもぶくれは口の高さであごが広く低い／逆三角は耳の下が張って速くすぼまる・ほっそりは上から細い・おもながは耳の下までほぼ真下
 */
const JAWS: readonly (readonly [string, number])[] = [
  ['C75 64 64.5 75 50 75', 75],
  ['C75 54.33 73.51 60.76 69.89 66.02 C65.53 72.34 58.08 78 50 78', 78],
  ['C75 51.6 73.1 56.6 71.7 59.6 C67.5 68.6 61 80 50 80', 80],
  ['C75 49.5 75.05 50.5 75.13 51.8 C75.3 54.6 75.4 57.4 75.4 60 C75.4 69 64.5 76.2 50 76.2', 76.2],
  ['C75 58 75.4 63.8 73.9 68.2 C72.2 73.1 66.6 74.9 61.2 76.2 C57.6 77.1 54 78 50 78', 78],
  ['C75 57 75.2 63.2 72.8 67.2 C70.8 70.5 65.6 73.1 61 75.55 C57.7 77.3 54.3 78 50 78', 78],
  ['C75 52.75 74.88 58.82 72.5 63 C70.66 66.22 66.36 70.47 63.57 73 C59.57 76.63 55.7 80 50 80', 80],
  ['C75 53.02 75.02 59.3 73.41 64.05 C70.19 73.51 59.92 80.5 50 80.5', 80.5],
  ['C75 52.38 75.95 54.96 75.95 57.68 C75.95 66.69 64.33 74 50 74', 74],
  ['C75 54.24 76.65 59.04 76.65 64 C76.65 72.12 65.46 78 50 78', 78],
];
export const SHAPE_NAMES = ['まる', 'たまご', 'ほっそり', 'ふっくら', 'しかく', 'ベース型', '逆三角', 'おもなが', 'まんまる', 'しもぶくれ'] as const;

/**
 * ほおに下りる髪の限り: 先は高さ TIP_Y まで・顔のふちから IN だけ内側まで・中心から HALF まで（髪の座標）。顔に付ける点（ほくろ）は、この内側に置く
 */
export const CHEEK_HAIR = { TIP_Y: 61, IN: 3.4, HALF: 18.4 } as const;

export const headPath = (shape: number) => sym(`M50 22 C63.8 22 75 33.6 75 48 ${JAWS[shape][0]}`);
export const chinY = (shape: number) => JAWS[shape][1];
/** 輪郭の下半分を、点の列にした物（右半分。(75, 48) からあごの中心まで） */
const JAW_LINES = JAWS.map(([d]) => pathPoints(`M75 48 ${d}`, 24)[0]);
/** 輪郭の下半分のふちの点（右半分。(75, 48) からあごの先まで。頭の座標） */
export const jawLine = (shape: number): readonly (readonly [number, number])[] => JAW_LINES[shape];
export function jawY(shape: number, dx: number): number {
  const x = 50 + Math.abs(dx);
  const pts = JAW_LINES[shape];
  let y = -Infinity;
  // 1つの髪で何百回も呼ばれるので、点は番号で読む（[a, b] = 点の書き方は、端末の上では何倍も遅い）
  for (let k = 1; k < pts.length; k++) {
    const ax = pts[k - 1][0];
    const ay = pts[k - 1][1];
    const bx = pts[k][0];
    const by = pts[k][1];
    if ((ax - x) * (bx - x) > 0) continue;
    y = Math.max(y, ax === bx ? Math.max(ay, by) : ay + ((by - ay) * (x - ax)) / (bx - ax));
  }
  return y;
}

export const EAR_NAMES = ['ふつう', '小さめ', '大きめ'] as const;
const EARS = [
  [24.6, 56.4, 4.3, 5.6],
  [25, 56.4, 3.5, 4.6],
  [24.2, 56.2, 5.2, 6.8],
] as const;
/** ほおのふちの x（右。頭の座標）: 高さ y（48 より下）で輪郭の線が通る所の、いちばん外 */
export function cheekX(shape: number, y: number): number {
  const pts = JAW_LINES[shape];
  let x = 50;
  // jawY と同じく、点は番号で読む
  for (let k = 1; k < pts.length; k++) {
    const ay = pts[k - 1][1];
    const by = pts[k][1];
    if ((ay - y) * (by - y) > 0) continue;
    const ax = pts[k - 1][0];
    const bx = pts[k][0];
    x = Math.max(x, ay === by ? Math.max(ax, bx) : ax + ((bx - ax) * (y - ay)) / (by - ay));
  }
  return x;
}
/** ピアスの穴の、耳に対する決まった位置: ふつうの耳の耳たぶのはし x と穴 x（耳が大きいと、穴ははしの半分だけ外へ動く）・耳たぶのはしからの高さ */
const HOLE = [76.69, 76.55] as const;
const HOLE_DY = -1.75;
/** 穴の位置の限り: 見えている耳たぶ（ほおのふち〜耳の外のふち）の幅の中で、ほおのふちからこの割合の間 */
const HOLE_SPAN = [0.3, 0.62] as const;
/** 穴から耳の外のふちまでに残す幅（いちばん大きい玉＝真珠の半径 1.2 ＋ 耳たぶの肌 0.2）。見えている耳たぶがせまいときは、外へはみ出すより、ほおにかかる方をえらぶ */
const HOLE_OUT = 1.4;
/** 穴の高さで見えていてほしい耳たぶの幅（粒のはば 2.1 ＋ 肌）。せまいとき（小さい耳 × ほおの広い輪郭）は、広く見える高さまで穴を上げる（耳は上ほど広い。HOLE_UP まで） */
const HOLE_NEED = 2.3;
const HOLE_UP = 0.8;
/**
 * ピアスの穴（右。頭の座標）。耳かざりを付ける所。
 *   穴は耳に決まった位置（耳たぶのまん中）。ただし、見えている耳たぶ（ほおのふち〜耳の外のふち）の中におさめる:
 *   ほおの広い輪郭（まんまる・しもぶくれ）でほおの紙がかかるときは外へ、ほおの細い輪郭で耳たぶの外のふちに寄るときは内へよける
 */
export const lobe = (kind: number, shape: number): [number, number] => {
  const [x, y, rx, ry] = EARS[kind];
  const fixed = HOLE[1] + (100 - x + rx * 0.3 - HOLE[0]) / 2;
  /** 高さ at で見えている耳たぶ [ほおのふち, 耳の外のふち] */
  const seen = (at: number): [number, number] => {
    const half = rx * Math.sqrt(Math.max(0, 1 - ((at - y) / ry) ** 2));
    return [Math.max(cheekX(shape, at), 100 - x - half), 100 - x + half];
  };
  let holeY = y + ry * 0.86 + HOLE_DY;
  for (let up = 0; up < HOLE_UP - 1e-9 && seen(holeY)[1] - seen(holeY)[0] < HOLE_NEED; up += 0.2) holeY -= 0.2;
  const [inner, out] = seen(holeY);
  return [r2(Math.min(Math.max(fixed, inner + (out - inner) * HOLE_SPAN[0]), inner + (out - inner) * HOLE_SPAN[1], Math.max(fixed, out - HOLE_OUT))), r2(holeY)];
};
export function ears(kind: number, skin: string, shade: string): Shape[] {
  const [x, y, rx, ry] = EARS[kind];
  return [oval(x, y, rx, ry, skin), oval(100 - x, y, rx, ry, skin)];
}

/** 首の右はし（左は 100 − NECK_X） */
export const NECK_X = 60;
/** えりの付け根（右）。肩の紙はここから外へ下りる */
export const COLLAR: readonly [number, number] = [60.8, 79.2];
/**
 * 肩の紙の外側（右半分）。枠（100×100）の中は、えりの付け根からなだらかに下りる肩。
 * 枠のはし（x = 100）のすぐ外（x = 101）で丸く腕へ下り、枠の下（y = 130）まで続く: 舞台のように枠より広く写しても、紙が四角く切れて見えない
 * 肩幅は 102（頭の紙の2.3倍・耳をふくむ頭の1.8倍）。アイコンでは肩が枠の左右いっぱいまであり、それを保てるいちばん狭い幅（これより広いと、舞台で肩が広すぎて見える）
 */
const SHOULDER = 'C68 79.9 81 83.4 91.5 88.8 C97.4 91.8 101 96.2 101 102.2 L101 130 L50 130';
/** 首まわりの切りこみ（右半分。前の中心からえりの付け根まで） */
export const NECKLINES = {
  crew: 'M50 85.4 C55.6 85.4 59.8 82.8 60.8 79.2',
  wide: 'M50 87.6 C56.6 87.6 60.4 84 60.8 79.2',
  v: 'M50 92.4 L60.8 79.2',
  shirt: 'M50 89.6 L60.8 79.2',
  sailor: 'M50 88.2 L60.8 79.2',
  // フードは、輪が首からはなれて開くので、切りこみも首の横より外まで（ここが首に近いと、輪と首の間の暗い内がわに服の色の切れはしがのぞく。切りこみのはしは輪の下にかくれる）
  hood: 'M50 90.6 C57.4 88 63 83.6 63.6 79.45',
  kimono: 'M50 95 L60.8 79.2',
  deep: 'M50 101 L60.8 79.2',
  open: 'M50 101 C52.6 93 58.4 85.4 60.8 79.2',
  high: 'M50 78.6 L60.8 79.2',
} as const;
/**
 * 体（首・肩・服）を下げる量（枠の座標）。あごの下に、どの輪郭でも首が見えるように、体をあごに合わせる:
 *   あごの先が低い輪郭（おもなが・ほっそり）と、首のはしでふちが低い輪郭（しかく・ベース型）では、そのぶん体を下げる。基準は「まる」（下げない）。上げることは無い
 *   これが無いと、あごがえりにかぶさる・首が見えず顔がえりにじかにのる
 *   首は「まる」より NECK_GIVE だけ短くなってよい（全部を下げると、あごの長い輪郭で服が枠の下へ切れてほとんど見えなくなる）
 */
export const NECK_GIVE = 1.5;
const DROPS = JAWS.map((_, shape) => {
  const side = (s: number) => hy(jawY(s, (NECK_X - 50) / HEAD_SX));
  return Math.round(Math.max(0, hy(chinY(shape)) - hy(chinY(0)) - NECK_GIVE, side(shape) - side(0) - NECK_GIVE) * 10) / 10;
});
export const bodyDrop = (shape: number): number => DROPS[shape] ?? 0;

/** 肩の紙（首まわりを切りこんだ形）。drop = 体を下げる量。首まわりの形と下げる量ごとに1回だけ作る（顔を変えるたびに、パスを作り直さない。組は首まわり 9 × 下げる量 10 まで） */
const shoulderPaths = new Map<string, string>();
export const shoulders = (neckline: keyof typeof NECKLINES, drop = 0): string => {
  const key = `${neckline}|${drop}`;
  let d = shoulderPaths.get(key);
  if (d === undefined) shoulderPaths.set(key, (d = lowerPath(sym(`${NECKLINES[neckline]} ${SHOULDER}`), drop)));
  return d;
};

/** 首（頭のうしろから、服の中まで）。drop = 体を下げる量（下のはしだけのばす。上は頭のうしろ） */
export const neck = (skin: string, drop = 0): Shape[] => [fill(`M${100 - NECK_X} 58 H${NECK_X} V${96 + drop} H${100 - NECK_X} Z`, skin)];
