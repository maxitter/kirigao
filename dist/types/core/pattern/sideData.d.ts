/**
 * 役割: 髪どうしを重ねる時の性質（純粋なデータ）。うしろ髪は「頭のどこに面があるか・横の面」、前髪は「横の終わり方・刈り方」の、自分の性質だけを書く。相手の番号は書かない。
 *   新しいうしろ髪・前髪を足したら、ここに1行足す（足し忘れは型エラー。BACK_NAMES・FRONT_NAMES と数が合わない）。
 *   合うかどうかは、足した1つだけで調べられる（tests/pattern-side.test.mjs）
 * 入出力: BACK_SIDES[うしろ髪の番号] → BackSide / FRONT_ENDS[前髪の番号] → FrontEnd（どちらも並びは番号と同じ。座標は髪の座標・右半分）
 *   読むのは side.ts。横の面は hairBack/（紙の外のふち）と hairFlow/join.ts（つなぎの紙）が、終わり方は hairFlow/ が使う。組み合わせの決まり（pairs.ts）・おまかせの顔（random.ts）も、ここの札で決まる
 */
import type { BACK_NAMES } from '../hairBack.ts';
import type { FRONT_NAMES, HAIRLINES } from '../hairFront.ts';
/** 名前の一覧と同じ数だけ書く並び（足りない・多いと型エラー） */
type PerItem<T extends readonly unknown[], V> = {
    readonly [K in keyof T]: V;
};
/** (79.2, 43)（side.ts の SHOULDER。頭の丸みの終わり）から続く3次曲線の、残り3点 */
export type Curve = readonly [x1: number, y1: number, x2: number, y2: number, x: number, y: number];
/** 水平に切る板（姫カット）。ほおの手前に下ろし、顔のふちへ合流させない */
export interface Plank {
    /** 切り口のいつもの高さ / ほおの広い輪郭で下げてよい上限（join.ts の plankFloor） */
    cut: number;
    drop: number;
    /** 切り口の、内のふちの x・外のふちの x */
    inner: number;
    outer: number;
    /** 切り口の内の角 → 内のふちの合流点 (71.9, 56) */
    rise: string;
}
/** 耳をかくす横の面 */
export interface SidePanel {
    /**
     * 外のふち。hairBack/ の横の紙（side.ts の outer）も、つなぎの紙も、この線から作る。
     *   横の紙のふちが1本の曲線でない髪型（波・はしの動く板・手前に別の束）だけは、つなぎが下りる線（ふちより外へ出さない）。横の紙は自分の線で描く
     */
    edge: Curve;
    /** つなぎが、外のふちに沿って下りる所（曲線のはじめから 0〜1） */
    along: number;
    /** つなぎの下の閉じ方: 沿い終わった点 → 内のふちの合流点 (71.9, 56)。書かなければ、内へ細くなって消える（join.ts） */
    close?: string;
    /**
     * 面が顔の横（顔のふちのすぐ外）をおおっている、下のはしの高さ。ほおをおおう紙（cover.ts の hugCover）は、これより下へ出さない（うしろ髪のすその下に、毛束だけがたれて見える）。
     *   面のいちばん低い所より上を書く。毛先がほおの高さで内へ入る短い髪は、毛先の手前まで
     */
    low: number;
    plank?: Plank;
}
export interface BackSide {
    /** 頭の上に髪の面があるか / 帽子の高さ（頭の横）に髪の面があるか */
    crown: boolean;
    temple: boolean;
    /** 横をおろして耳をすっかりかくす髪型だけ: 横の面。あれば、耳の紙を置かず、前髪とつなぎの紙でつなぐ */
    panel?: SidePanel;
    /** 面に重ねる毛束（hairFlow/behind.ts）: まっすぐ・波うつ。無ければ重ねない */
    strands?: 'down' | 'wave';
    /** うしろへ引いて結ぶ髪: 頭に沿う髪の面（hairBack.ts の SLICK）を、いちばん奥に敷く（結び目・玉だけが、頭から浮かない） */
    slick?: true;
    /** 頭ぜんたいが巻き毛: 巻いた前髪（FrontEnd の curly）とだけ重ねる（まっすぐな前髪だと、もこもこの手前に髪のかぶとをのせたように見える。pairs.ts） */
    curly?: true;
}
export declare const BACK_SIDES: PerItem<typeof BACK_NAMES, BackSide>;
/**
 * 前髪の横の終わり方（つなぎの紙の内のふちの、上のはしの形）:
 *   curl  … 巻き毛・刈った髪・髪なし。つなぎの紙は要らない
 *   lock  … 横の毛束の先で終わる（ふつうの前髪）
 *   comb  … とかし上げて生えぎわを見せる。生えぎわの線から1本で続け、いちばん下の毛束の切れはしを上までおおう（生えぎわの終わりで段を作ると、目の横がくびれて電球の形に見える）
 *   arc   … 下のふちの弧が、そのまま横の髪のたてのふちに変わる
 */
export type End = 'curl' | 'lock' | 'comb' | 'arc';
export interface FrontEnd {
    end: End;
    /** 頭に沿ってうすい髪: もみあげを顔のふちで終える・うしろ髪の面やかぶり物と組む時は、ほかの前髪と同じ厚みにする */
    thin?: true;
    /** 頭ぜんたいを短く刈った髪（頭の紙より外へふくらまない）: うしろ髪を重ねない（刈った頭に長い髪を付けたように見える。pairs.ts）・かぶり物は頭の大きさで置く（hairFront.ts の isFlatFront） */
    cropped?: true;
    /** 上の髪に、頭に沿う低い形（hairFront.ts の front の low）を持つ: うしろ髪の頭の面も深い帽子も無い時は、その形で描く（横に髪が無いと、ふつうの高さでは頭がたてに長く見える） */
    low?: true;
    /** 巻いた前髪: 頭ぜんたいが巻き毛のうしろ髪（BackSide の curly）と重ねてよい */
    curly?: true;
    /** 似合ううしろ髪の長さ（短い・長い）。おまかせの顔（random.ts）が選ぶ時だけに使う。無ければ、どれとも組む */
    suits?: 'short' | 'long';
}
/** とかし上げる前髪の番号（文字）。生えぎわの線（hairFront.ts の HAIRLINES）を持つ前髪と、必ず同じ（ちがうと型エラー） */
type Combed = `${keyof typeof HAIRLINES}`;
type FrontEnds<T extends readonly unknown[]> = {
    readonly [K in keyof T]: K extends Combed ? FrontEnd & {
        end: 'comb';
    } : FrontEnd & {
        end: Exclude<End, 'comb'>;
    };
};
export declare const FRONT_ENDS: FrontEnds<typeof FRONT_NAMES>;
export {};
