/**
 * 役割: 前髪・トップの形（純粋なデータ）。頭の上にかぶさる髪（頭のてっぺん〜生えぎわ・前髪）を描く。顔より手前に置く。
 *   外側の輪郭（TOP）はどの前髪でもほぼ同じなので、うしろ髪（hairBack.ts）と自由に組み合わせられる。同じ色で重ねると1つの形に見える。
 *   こめかみの終わり方は2つ: LOCK（目の横までかかる髪）／ BURN（短いもみあげ）。先はどちらも hairFlow.ts の毛束が作る。
 *   刈った髪（坊主・刈り上げ）は、髪の紙をのせるのではなく、頭の紙に貼る紙として別に返す（shaved）。頭の座標で描き、頭の形で切り抜く（頭からはみ出さない）。
 *   色は、肌と髪を混ぜた不透明の色を、描く側（draw.ts）が渡す。紙は半透明にしない。
 * 入出力: front(kind, color, layer?, joined?, afro?, low?) → Shape[]（joined = 横をおろしたうしろ髪と重ねるとき true。ツーブロック・マッシュ・つんつんの横が変わる。
 *     low = ツーブロックの上の髪を頭に沿う低い形にする。draw.ts が、うしろ髪の頭の面も深い帽子も無い顔だけ true にする（かざり・帯はのせてよい）。ほかの髪型では何も変わらない）/ shaved(kind, color) → Shape[] / FRONT_NAMES（並びは番号と同じ）/ TOP（外側の輪郭の右半分。うしろ髪もここから続ける）
 *   HAIRLINES → おでこを出す髪の生えぎわの線（hairFlow.ts が、ここから毛束をとかし上げる）
 *   図形の o: 1 … 下敷き（draw.ts の hairFill）にも frontCap にも入れない印（はね毛・巻き毛のうず）。見た目は不透明のまま
 *   frontCap(kind) → 毛先の紙（hairFlow.ts の free）を収める形。「前髪の土台の、上の輪郭」より下ぜんぶ（こめかみの高さ CAP_Y より下は、左右に限りなし）。
 *     毛先の紙は、この形で切り抜いて描く（layers.ts の under）。だから、どの前髪でも、毛先が頭の上や横から飛び出さない。土台が無ければ undefined
 */
import { type Shape } from './geom.ts';
export declare const FRONT_NAMES: readonly ['なし', '坊主', 'みじかい', 'ぱっつん', '短いぱっつん', 'まるい前髪', 'ななめ分け（右流し）', 'ななめ分け（左流し）', 'センター分け', '長め', '七三分け', 'マッシュ', 'シースルー', 'アップバング', 'つんつん', 'オールバック', 'M字', 'おでこ広め', 'くるくる', 'ギザギザ', 'アシメ', 'ながし前髪', 'おでこ出し', 'ぴょこ', 'ふたつ分け', 'ツーブロック', 'ベリーショート', 'ななめぱっつん', '七三分け（逆）', '重めぱっつん', 'ソフトモヒカン', 'センターパート', 'コンマヘア', '顔まわり', 'ツイストパーマ', 'かきあげ'];
/** 髪の外側の輪郭（右半分。上の中心から右のこめかみ (79.2, 43) まで） */
export declare const TOP = "M50 16.5 C67 16.5 79.5 28 79.2 43";
/** 頭に貼る髪の面を持つ前髪か */
export declare const hasShaved: (kind: number) => boolean;
/**
 * ソフトモヒカン（髪の座標）: ベリーショートと同じ作りの「頭に沿う1枚の短い髪」＋ 頭の上に立てた毛先4つ。
 *   「坊主にかつらをのせた」ように見せない。のせた物に見えるもとは4つ:
 *     ① 横の面の色が上の髪とちがう（明るい色だと肌に見える）② 上の髪のすそがこめかみの上で終わって段・歯になる ③ すそに濃いふち・影が1周する ④ 外の線が頭より外へ張る。
 *   だから: 横も髪と同じ色（SHAVED_TONE[30] = 1。色のちがう面を作らない）・外の線は頭のふちに沿って、こめかみの下の細い先（72.5, 47.2）まで1本で続く
 *     （先は頭のふちの内へゆっくり入って終わる ＝ 段が無い）・土台は影を落とさない（lift 0。同じ色のもみあげの上でつぎ目を作らない）。
 *   下のふち = 坊主の生えぎわ（SHAVED の内のふち）と同じ線（0.36 下）。生えぎわの角（67.2, 39.6）から先は、頭に貼ったもみあげの生えぎわへゆっくり乗りかえる。
 *   毛先は4つ。まん中から左右 9 の中に広げる（頭のはばの4割。まん中の細いかたまりだと、頭がとがって玉ねぎ・栗に見える）。高さも間もちがう（左右対称の山の列は、王冠に見える）。左はなだらか・右は急。
 *   こめかみより上の外の線は、左右とも毛先の根もとまでゆるい1本の線（途中で内へくびれてまた張ると、上の髪がふたに見える。頭の丸みのまますぼめると頭がとがる）。はばは頭の横より外へ出さない（出すとかさに見える）。
 *   HAWK_TIPS = 毛先 [x, y]。hairFlow.ts の毛束もこの先へ向かう（外の2本はこめかみの下まで続く）
 */
export declare const HAWK_TIPS: readonly [readonly [44, 18.5], readonly [49.2, 16.9], readonly [54, 16.7], readonly [58.2, 18.3]];
/** 頭の上に髪の紙がある前髪か（形から決まる）。無い前髪（なし・坊主）には、髪かざりをとめられない。ソフトモヒカンは、頭の上を髪がおおうのでとめられる */
export declare function hasTop(kind: number): boolean;
/** 頭の紙より外へふくらまない前髪か: 髪の紙が無い（なし・坊主）か、頭ぜんたいを短く刈った髪（札 cropped。ソフトモヒカン）。かぶり物は頭の大きさで置く（hats.ts）。深い帽子の下のソフトモヒカンは、頭に貼った髪の面（横の髪）だけを見せる（hatUnder.ts） */
export declare const isFlatFront: (kind: number) => boolean;
/**
 * 刈った面の色: 肌から髪へ寄せる割合（1 = 髪の色そのまま）。
 *   坊主はうすく。ツーブロックの横は濃く（うすいと、坊主に髪をのせたように見える）。
 *   ソフトモヒカンは髪と同じ色（上の髪の下うめと、耳の前のもみあげ。色のちがう面を作らない）
 * shaved(kind, skin, hair, tone?) → 頭の紙に貼る髪の面（layers.ts の hairShaved。不透明の色）。持たない前髪は空。
 *   tone … 色だけこの前髪の横の色（SHAVED_TONE）にする番号。深い帽子の下のツーブロック・ソフトモヒカンは、形は坊主と同じ・色はその髪の横の色（帽子をかぶっても髪の濃さを変えない）
 */
export declare const SHAVED_TONE: Readonly<Record<number, number>>;
export declare const shaved: (kind: number, skin: string, hair: string, tone?: number) => Shape[];
export declare const HAIRLINES: Readonly<Record<13 | 15 | 16 | 17 | 22 | 35, string>>;
/**
 * つんつんの毛先と谷（髪の座標。左 → 右）。土台の輪郭も、hairFlow.ts の毛束の紙も、この同じ点から作る（毛束の紙は輪郭より必ず内がわ）。
 *   高さ・間・太さをふぞろいにして、外へ行くほど寝かせる（同じ山がまっすぐ並ぶと王かんに見える）。いちばん外の毛先は、もみあげからななめ上への1本の線の先（まん中から 33.7 まで。帽子の切り口の高さでは頭の輪郭までもどる＝帽子の横にはみ出さない）
 */
export declare const SPIKE_TIPS: readonly [readonly [17.6, 19], readonly [23.8, 13], readonly [33.8, 11], readonly [45.4, 6.2], readonly [58.8, 9], readonly [67.8, 12.6], readonly [76.4, 15.2], readonly [82.4, 20.8]];
export declare const SPIKE_DIPS: readonly [readonly [25, 25.4], readonly [30.2, 21.8], readonly [42, 16.8], readonly [52, 15.8], readonly [61.8, 16.2], readonly [70.4, 22.4], readonly [75.2, 27]];
type Dot = readonly [number, number];
/** つんつんの毛束の並び: tips = 毛先（数だけの所は玉をのせる台。谷から谷へのなめらかな弧。数はふくらみの大きさ ＝ 弧の高さの2倍）/ dips = 谷 / roots = 毛束の根もとの境 / tones = 紙の色 */
export interface SpikeRow {
    tips: readonly (Dot | number)[];
    dips: readonly Dot[];
    roots: readonly number[];
    tones: readonly (0 | 1 | 2)[];
}
/** 立つ毛のある前髪 → 玉のある頭での並び（番号 → 並び）。どれを使うかは、玉のはばが台に収まるかで決まる（pattern/topStand.ts）。0 番は無い（0 = いつもの並び） */
export declare const STAND_ROWS: Readonly<Record<number, Readonly<Record<number, SpikeRow>>>>;
/** その並び（hairFlow.ts の毛束の紙が、土台と同じ点から作る） */
export declare const cradleRow: (cradle: number) => SpikeRow | undefined;
/** 頭の上に玉がある時のつんつんの土台（front(14) のかわり） */
export declare const cradled: (cradle: number, c: string, joined: boolean) => Shape[];
/** その毛束の紙を収める形（frontCap(14) のかわり）: 土台の上の輪郭より下 */
export declare const cradleCap: (cradle: number, joined: boolean) => Shape;
/** ぴょこのはね毛（髪の座標）: つむじ（頭のふちの少し下）から細く生え始める長短2本。hairFlow.ts も、頭の上にのる分を同じ形でいちばん手前に描く（髪から生えて見える） */
export declare const AHOGE = "M50.2 25.4 C49.2 19.6 50.2 11.6 54.8 7.4 C52.8 11.4 51.8 17.6 50.8 25.4 Z M49.4 24.6 C49.6 19.6 48.2 15 44.8 12.6 C48.4 14.2 50.6 18.6 50 24.6 Z";
/** はね毛のある前髪 → はね毛の形と、頭の上の玉にかかる時に横へ回す角度（度。頭の丸みに沿って右へ。使うかは pattern/topStand.ts が、玉の範囲から決める） */
export declare const TUFTS: Readonly<Record<number, {
    d: string;
    turn: number;
}>>;
export declare function front(kind: number, c: string, layer?: string, joined?: boolean, afro?: boolean, low?: boolean): Shape[];
/** こめかみの高さ（髪の座標）。これより下では、毛先の紙を左右に切らない */
export declare const CAP_Y = 43;
/** 毛先の紙を収める形（入出力は冒頭）。前髪の種類ごとに1回だけ作る */
export declare function frontCap(kind: number, full?: boolean): Shape | undefined;
export {};
