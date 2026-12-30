import { type Sheet, type Tone } from './sheet.ts';
/** 生えぎわ（path。右のもみあげから左のもみあげまで）より上の、髪の面の範囲。毛束の影をおでこ・耳へ出さない */
export declare const above: (path: string) => string;
/**
 * 生えぎわからとかし上げる毛束。根もとの切り口は生えぎわの線そのもの（となりの毛束とつながって、1本のなめらかな生えぎわに見える）。
 *   path = 生えぎわ（hairFront.ts の HAIRLINES。髪の座標）/ cuts = 毛束の境目（線の 0〜1。奥から手前の順の並び）/ tones = 色
 *   drift = 毛先へ向かう間の曲がり [横, たて]（進んだ長さの2乗にかける）
 *   part = まん中の分け目のはばの半分（左右の紙の間をあけて、分け目の線を見せる。生えぎわでは 1 点にとじる。even のときだけ）
 *   even = 線が右半分（こめかみ → まん中）のとき、左右で1枚にする
 *   生えぎわの影は、いちばん下に敷く1枚（全部の毛束を合わせた形）だけが落とす。ここで作るのは、髪の色の土台だけ。明るさのちがう毛束は、locks が影のある紙でこの上に重ねる
 *   下敷き（同じ土台を頭の大きさで敷いた紙。draw.ts の hairFill）は、土台より少し内がわにのぞいて、濃いふちに見える。根もとをその外まで下ろしてかくす
 */
export declare function comb(path: string, cuts: readonly number[], tones: readonly Tone[], { drift, even, len, part }?: {
    drift?: readonly [number, number] | undefined;
    even?: boolean | undefined;
    len?: number | undefined;
    part?: number | undefined;
}): Sheet[];
/** 右半分の生えぎわ → 右のもみあげから左のもみあげまで */
export declare const whole: (path: string) => string;
/**
 * とかし上げた髪の毛束 [根もとのはし, はし（どちらも生えぎわの線の 0〜1）, 先 x, y]。左の外から → 右の外から、まん中へ重ねる。
 *   頭の丸みに沿って1方向に曲がり、頭頂へ向かって細くなって髪の中で消える。太さ・長さ・間はふぞろいで、左右もちがえる
 *   （ふちがまっすぐな帯・頭の輪郭で四角く切れる帯は、ガラスに映った光・帽子のしまに見える。先は頭の輪郭より内で終わらせ、ふちは弧にする ＝ 決まり F40）
 */
export declare const COMB_LOCKS: Readonly<Record<number, readonly (readonly [number, number, number, number])[]>>;
/** とかし上げた髪の毛束（COMB_LOCKS）を、1本ずつの紙にして重ねる。comb の印は付けない: つなぎの紙（join）の上にのせる（下に敷くと、つなぎの紙の上のはしが毛束を切って「く」の字に折れて見える） */
export declare const locks: (path: string, list: readonly (readonly [number, number, number, number])[]) => Sheet[];
