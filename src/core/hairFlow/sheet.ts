/**
 * 役割: 髪の毛束の紙の土台の道具（紙1枚の型・毛束を紙にする関数・重ね順・曲線の切り取り）。hairFlow/ のほかのファイルが使う
 * 入出力: Sheet（紙1枚）・Strand（毛束1本）・Spine（毛束の通り道）・Tone（紙の色の番号）
 *   one・both・pairOf・turns → 毛束やパスから Sheet を作る / weave(list) → 1つおきに手前へ出した並び
 *   upTo(始点, 3次曲線, t) → [はじめから t までの曲線, 切った点 x, y] / mirrorSpine → 左右に返した通り道 / r2 → 小数 2 けたに丸めた数。座標はどれも頭（髪）の座標
 */
import { flip, ribbon } from '../geom.ts';

export type Spine = readonly (readonly [number, number])[];
export interface Strand {
  spine: Spine;
  w: number;
  root?: number;
  tip?: number;
}

/** 前髪の毛束の紙1枚。tone = 紙の色（0: 髪の色 / 1: 明るさの違う色 / 2: そのまん中） */
export interface Sheet {
  tone: 0 | 1 | 2;
  d: string;
  /** 紙の浮き（影の強さ）。無ければ層の値。0 = 影なし（下の紙とひと続きに見せる） */
  lift?: number;
  /** 紙のふちの線の太さ（無しは 0.4）。土台・うしろ髪の面と同じ所までおおう紙は 1.2 */
  w?: number;
  /** とかし上げた毛束（もみあげの先まで1枚で続く。つなぎの紙は、この上に敷く） */
  comb?: true;
  /** 紙と影を、この形の中だけに描く（毛束の影は髪の上だけに落とす。おでこへ出すと、つぎ目ごとに影の点が並ぶ） */
  within?: string;
}
export type Tone = Sheet['tone'];
/** 髪の面に重ねる毛束の浮き（影の強さ） */
export const LOCK_LIFT = 1.3;

export const r2 = (v: number) => Math.round(v * 100) / 100;
export const mirrorSpine = (spine: Spine): Spine => spine.map(([x, y]) => [100 - x, y] as const);

/** 毛束1本 */
export const one = (tone: Tone, spine: Spine, w: number, tip = 0.1, root = 0.55): Sheet => ({ tone, d: ribbon(spine, w, { root, tip }) });
/** 右の毛束と、左右に返した毛束を、1枚の紙にする */
export const both = (tone: Tone, spine: Spine, w: number, tip = 0.1, root = 0.55): Sheet => ({
  tone,
  d: `${ribbon(spine, w, { root, tip })} ${ribbon(mirrorSpine(spine), w, { root, tip })}`,
});
/** 毛束の列を、交互の色の紙にする（ななめに流す髪。first = 1枚目の色） */
export const turns = (list: Strand[], first: 0 | 1): Sheet[] => list.map((s, i) => ({ tone: (i % 2 ? 1 - first : first) as Tone, d: ribbon(s.spine, s.w, { root: s.root, tip: s.tip }) }));
/** 右の形（パス）と、左右に返した形を、1枚の紙にする */
export const pairOf = (tone: Tone, d: string): Sheet => ({ tone, d: `${d} ${flip(d)}` });
/**
 * 1つおきに手前へ出す（どの毛束も、となりの上か下になる）。
 *   下の毛束の影は、手前の毛束がすっかりおおうので描かない（図形を減らす。見た目は同じ）。右のはしの毛束だけは、となりが無いので影が見える
 *   even = 1本目（0 から数えた偶数番目）を奥にするか
 */
export const weave = (list: Sheet[], even = true): Sheet[] => [
  ...list.filter((_, i) => (i % 2 === 0) === even).map((s): Sheet => (s === list[list.length - 1] ? s : { ...s, lift: 0 })),
  ...list.filter((_, i) => (i % 2 === 1) === even),
];
/** 3次曲線（始点 p・終点まで6つの数）を、はじめから t の所で切った物。[C の文字列, 切った点] */
export function upTo([x0, y0]: readonly [number, number], [x1, y1, x2, y2, x3, y3]: readonly number[], t: number): [string, number, number] {
  const mid = (a: number, b: number) => a + (b - a) * t;
  const [ax, ay, bx, by, cx, cy] = [mid(x0, x1), mid(y0, y1), mid(x1, x2), mid(y1, y2), mid(x2, x3), mid(y2, y3)];
  const [dx, dy, ex, ey] = [mid(ax, bx), mid(ay, by), mid(bx, cx), mid(by, cy)];
  const [px, py] = [r2(mid(dx, ex)), r2(mid(dy, ey))];
  return [`C${r2(ax)} ${r2(ay)} ${r2(dx)} ${r2(dy)} ${px} ${py}`, px, py];
}
