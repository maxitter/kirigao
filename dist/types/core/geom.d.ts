/**
 * 役割: 似顔絵の図形を作る道具（純粋な関数）。座標は 100×100 の枠、顔の中心は x=50。
 * 入出力:
 *   Shape … 描く図形1つ（p=パス / c=円 / e=楕円）。f=塗り・s=線の色・w=線の太さ・o=不透明度。線の端と角はいつも丸
 *     tuft=頭の上に立つはね毛の印（おだんごの横へ回すのは、これだけ。hairBack/buns.ts の tuftBeside）
 *     lift=紙の浮き（影の強さ。省くと、入っているグループの lift。0 は影なし＝紙に刷った印）
 *   flat(shape) → 影を付けない図形にする
 *   sym(half) → 右半分（上の中心 x=50 から下の中心 x=50 まで。絶対座標の M/L/C/Q/H/V）を左右対称に閉じたパス
 *   flip(d) → 絶対座標のパスを左右反転（x → 100−x）/ mirrorBack(d) → 右側の開いたパスを反転して逆にたどる線分の列（左半分を閉じるのに使う）/ reversed(d) → 輪1つを逆にたどる同じ形
 *   blob(pts, tension?) → 点を滑らかにつなぐ閉じたパス。[x, y, 1] は角 / wave(pts) → 閉じない滑らかな線
 *   mirrorPts(right) → 右半分の点の列（上の中心〜下の中心）を一周の点の列にする
 *   mix(a, b, t) → 色の混ぜ合わせ（#RRGGBB）
 *   ribbon(spine, w, { root?, tip? }) → 毛束の紙（葉っぱ形）のパス。spine=根もとから先への通り道（2〜5点。なめらかにつなぐ）
 *     w=まん中の太さ / root・tip=根もと・先の太さの割合（既定 0.55・0.08。tip が 0.3 以上なら先を切りそろえた形）
 *   pathPoints(d, n?) → パス（絶対座標の M L C Q H V A Z と、相対の l）を、輪ごとの点の列にする（曲線は n 等分・円弧は 2n 等分。知らない命令は例外）
 *   arcPoints(x, y, v, steps) → 円弧（A）を点の列にする / arcFrame(x, y, v) → 円弧の下ごしらえ（実際に描かれる半径など）
 */
/** A path, a circle or an ellipse. `f` is the fill, `s` the stroke, `w` its width, `o` the opacity and `lift` the height above the paper below. */
export type Shape = {
    k: 'p';
    d: string;
    f?: string;
    s?: string;
    w?: number;
    o?: number;
    lift?: number;
    within?: string;
    rule?: 'evenodd';
    tuft?: true;
} | {
    k: 'c';
    x: number;
    y: number;
    r: number;
    f?: string;
    s?: string;
    w?: number;
    o?: number;
    lift?: number;
    within?: string;
    tuft?: true;
} | {
    k: 'e';
    x: number;
    y: number;
    rx: number;
    ry: number;
    rot?: number;
    f?: string;
    s?: string;
    w?: number;
    o?: number;
    lift?: number;
    within?: string;
    tuft?: true;
};
export type Pt = readonly [number, number] | readonly [number, number, number];
export declare function mix(a: string, b: string, t: number): string;
export declare const fill: (d: string, f: string, o?: number) => Shape;
/** 塗り＋同じ色の線（角を丸める） */
export declare const soft: (d: string, f: string, w?: number) => Shape;
export declare const line: (d: string, s: string, w?: number, o?: number) => Shape;
export declare const dot: (x: number, y: number, r: number, f: string, o?: number) => Shape;
export declare const oval: (x: number, y: number, rx: number, ry: number, f: string, rot?: number, o?: number) => Shape;
export declare const flat: <T extends Shape>(s: T) => T;
/** パスを左右に返す（x → 100 − x。絶対座標の M L C Q H V Z だけ）。H は x を返し、V はそのまま */
export declare function flip(d: string): string;
/** パスを dy だけ下へずらす（絶対座標の M L C Q H V Z だけ。flip と同じ読み方） */
export declare function lowerPath(d: string, dy: number): string;
/** 図形を dy だけ下へずらす */
export declare const lower: <T extends Shape>(s: T, dy: number) => T;
/** 右側の開いたパス（M から）を左右反転して、終点から始点へ逆にたどる線分の列（M なし）。対称な形の左半分を作る */
export declare function mirrorBack(d: string): string;
/** パスの輪1つを、同じ形のまま逆にたどる（絶対座標の M L C Q H V Z だけ） */
export declare function reversed(d: string): string;
export declare function sym(half: string): string;
export declare const blob: (pts: readonly Pt[], tension?: number) => string;
export declare const wave: (pts: readonly Pt[], tension?: number) => string;
export declare function mirrorPts(right: readonly Pt[]): Pt[];
export declare function ribbon(spine: readonly (readonly [number, number])[], w: number, opt?: {
    root?: number;
    tip?: number;
}): string;
/** 円弧（A）の下ごしらえ。rx・ry = 実際に描かれる半径（始点から終点へ届かない半径は、SVG の仕様どおり届く大きさまで広げたあと）・cos・sin = 回転・ux・uy = 回転を戻した半分の弦 */
export interface ArcFrame {
    rx: number;
    ry: number;
    cos: number;
    sin: number;
    ux: number;
    uy: number;
}
/** 円弧（A）の下ごしらえを作る（v は arcPoints と同じ）。描く物が無い（半径 0・始点と終点が同じ）なら null */
export declare function arcFrame(x: number, y: number, v: readonly number[]): ArcFrame | null;
/**
 * 円弧（A）を点の列にする。(x, y) = 始点・v = [rx, ry, 回転, 大きい弧, 向き, 終点 x, 終点 y]（SVG の仕様の、終点 → 中心の直し方）。steps 等分。
 * frame = 下ごしらえ（arcFrame をもう呼んだ人が渡す。同じ計算を2回しない）
 */
export declare function arcPoints(x: number, y: number, v: readonly number[], steps: number, frame?: ArcFrame | null): [number, number][];
/** パス（絶対座標の M L C Q H V A Z と、相対の l）を、輪（サブパス）ごとの点の列にする。曲線は n 等分・円弧は 2n 等分する。知らない命令は例外（黙って形を変えない） */
export declare function pathPoints(d: string, n?: number): [number, number][][];
