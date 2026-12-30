/**
 * 役割: パーツの組み合わせの決まり。どの組み合わせを選んでも、現実にあり得ない絵にしない（「選ぶと絵が破綻する」を無くす）し、選んだのに絵が変わらない、も無くす。
 * 入出力:
 *   wornFace(face) → 実際に描く顔（選んだ番号 → 描く番号。変える所が無ければ同じ物を返す）。絵を組み立てる入口（faceArt）で1回だけ通す
 *     ① 前髪「なし」× うしろ髪（なし・サイドだけのほか全部）→ 上の髪を描く。巻いたうしろ髪（アフロ・パーマ）にはくるくる、ほかはオールバック
 *        （額からてっぺんまで肌のままだと、はげた頭に髪をかぶったように見える。えりあしだけでも、坊主頭の耳の下から髪が出て見える）
 *     ② 横を刈った前髪（坊主・ソフトモヒカン）× うしろ髪 → うしろ髪は描かない（刈った頭に長い髪・うなじの髪を付けたように見える）
 *     ③ 髪に留めるかざり（wornData.ts の HAT_SITS が pin）× 留める髪が無い頭（前髪がなし・坊主で、うしろ髪も頭の上に無い）→ かざりは描かない（肌に貼ったように見える）
 *     ④ 巻いたうしろ髪（アフロ・パーマ）× 巻いていない前髪 → うしろ髪は描かない（もこもこの手前に、まっすぐな髪のかぶとをのせたように見える）
 *     選んだ番号そのものは変えない（保存する顔・選ぶ画面の印はそのまま）
 *   pickFace(face, part, value) → そのパーツを value に選んだあとの顔。選ぶ画面のタイルの絵と、タイルを押したときの顔の両方がこれを使う（タイルの絵＝押したあとの顔）
 *     横を刈った前髪のまま、うしろ髪を選んだら、前髪をオールバックに替える（② のままだと、どのうしろ髪を選んでも絵が変わらない）
 *     巻いていない前髪のまま、アフロ・パーマを選んだら、前髪をくるくるに替える（④ のままだと、選んでも絵に出ない）。前髪「なし」はそのまま（① でくるくるに描かれる）
 *     逆（うしろ髪のあるまま坊主・ソフトモヒカンを選ぶ・アフロのまままっすぐな前髪を選ぶ）は、番号を変えない。うしろ髪は ②④ で描かれず、合う前髪に戻すとまた出る
 *   shownOf(face, part, count) → 選ぶ画面に並べる番号（小さい順）。押したあとの絵が、もっと小さい番号のタイルと同じになる番号は並べない（同じ絵のタイルを2つ並べない）
 *     前髪: うしろ髪のある顔では「なし」が ① でオールバック（巻いたうしろ髪ならくるくる）の絵になるので、オールバック（くるくる）のタイルは並べない（「なし」がその絵のタイル）
 *     かぶり物: 留める髪の無い頭では、髪に留めるかざり（③）は「なし」と同じ絵になるので並べない。前髪・うしろ髪・かぶり物のほかのパーツは全部並べる
 *   markOf(face, part) → 選ぶ画面で印を付ける番号: 並べたタイルのうち、押しても絵が変わらない（＝ いまの絵の）タイルの番号
 *     選んだ物が組み合わせの決まり（②③④・サイドだけ）で絵に出ていない間は 0（「なし」）。オールバックを選んだ顔にうしろ髪があれば、印は「なし」（同じ絵の、並んでいるほうのタイル）
 *     印の付いたタイルの物は、いつも絵に出ている（印がアフロに付いているのに絵はアフロでない、を無くす）。印はいつも並べたタイルのどれかに付く
 *     どのパーツが当てはまるかは、パーツ自身の札（pattern/sideData.ts の cropped・curly と面の有無・pattern/wornData.ts の HAT_SITS）で決まる。番号の一覧は持たない
 *   hidesShavedSide(face) → 頭に貼った刈った面（ツーブロック）を出さない顔か（頭の横に面のあるうしろ髪と重ねるとき。横の髪の下から刈った色をのぞかせない）。描く顔（wornFace のあと）を渡す
 * テスト: tests/pairs.test.mjs
 */
import { type Face, type FacePart } from './code.ts';
/** 前髪「なし」の代わりに描く上の髪（オールバック） */
export declare const SLICK_FRONT = 15;
/** 巻いたうしろ髪に合わせて描く・替える上の髪（くるくる） */
export declare const CURLY_FRONT = 18;
/** その性質の番号の列（札から作る。小さい順） */
export declare const PINNED_HATS: readonly number[];
export declare const CURLY_BACKS: readonly number[];
/** The face as it is really drawn, after settling combinations that cannot be worn together. */
export declare function wornFace(face: Face): Face;
/** The face after picking `value` for `part`. Also changes the hair when the new part would be hidden otherwise. */
export declare function pickFace(face: Face, part: FacePart, picked: number): Face;
export declare const hidesShavedSide: (face: Face) => boolean;
/** The kinds to show as tiles, without the ones that would look the same as another. */
export declare function shownOf(face: Face, part: FacePart, count: number): number[];
/** The tile to highlight for a face. */
export declare function markOf(face: Face, part: FacePart): number;
