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
import { type Shape } from './geom.ts';
export declare const HAT_NAMES: readonly ['なし', 'キャップ', 'ニット帽', 'ポンポンニット', 'バケットハット', '麦わら帽子', 'ベレー帽', 'カチューシャ', 'リボン', 'ヘアピン', '花かざり', 'ヘッドホン', 'はちまき', '学生帽', '角帽', '王冠', '中折れハット', 'キャスケット', 'うしろ向きキャップ', 'ヘアバンド'];
export declare const hasHatColor: (kind: number) => boolean;
export declare const hatCoversEars: (kind: number) => boolean;
/** 帯のはし（帽子の座標）: y = はしがある高さ（上・下）・x = はし（左・右）・knot = 右のはしを結び目がかくす（左だけを髪のふちに合わせる。結び目・たれは動かさない）。帯の形を変えたら、ここも直す（tests/pattern-seat.test.mjs が形と比べる） */
export declare const BAND_ENDS: Readonly<Record<number, {
    y: readonly [number, number];
    x: readonly [number, number];
    knot?: true;
}>>;
/** はちまきの帯のまん中の線（帽子の座標）: 両はし (50 ± half, y)・まん中の曲げの点の高さ mid。hatUnder.ts が、ここで髪を帯の上と下に分ける */
export declare const HACHIMAKI: {
    readonly half: 29.6;
    readonly y: 41.3;
    readonly mid: 36.2;
};
/** 王冠の寸法（帽子の座標）: 下の角のまん中からの距離・下の角の高さ・山の間の谷の高さ。hatUnder.ts が、王冠の中に残す髪をここから決める */
export declare const TIARA: {
    readonly half: 22.4;
    readonly foot: 26.2;
    readonly dip: 19;
};
export declare function hat(kind: number, c: string): {
    behind: Shape[];
    front: Shape[];
    hatY: number | null;
    hemX?: number;
    bareLift?: number;
    bareFront?: Shape[];
    lowFront?: Shape[];
    holeFill?: string;
    bareHoleFill?: string;
    overEars?: true;
    inner?: number;
};
