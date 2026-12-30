/**
 * 役割: 似顔絵の「紙の重なり」の定義（純粋なデータ）。どの紙がどの紙の上か（重なり順）・どれだけ浮いているか（影）・
 *   どの座標で描くか・何で切り抜くかを、この表1つで決める。draw.ts は、この表の順に図形を入れるだけで、並びを自分では決めない。
 *   重なりを変えるときは、この表の行を動かし、ORDER_RULES（守る決まり）を見直す。layers.test.mjs が確かめる。
 * 入出力:
 *   LAYERS … 紙の層の表。下（奥）から上（手前）の順
 *     key＝層の名前 / name＝何の紙か
 *     space＝描く座標（frame: 100×100 の枠そのまま / head: 頭の座標 / hair: 髪の座標（頭より少し大きい）/ part: 部品ごとの置き場所（目・口・めがねなど））
 *     lift＝紙の浮き（下の紙に落とす影の強さ。0 は影なし＝下の紙に貼りついている。図形に lift があれば、そちらを使う）
 *       目安: 2＝髪・帽子の紙 / 1.6〜1.7＝顔・首・肩の紙 / 1 前後＝えり・耳・めがね・ひげ / 0.3〜0.6＝目鼻口・眉・耳かざりの小さな紙片
 *     each＝図形1つずつが別の紙（1枚ずつ影を落とす）。無ければ、層ぜんぶで1枚の紙
 *     clip＝切り抜き（face: 輪郭の内側だけ / torso: 肩の紙の内側だけ / underHat: 帽子をかぶっているとき、帽子より下だけ）
 *     base＝毛束の層。髪・ひげの土台の形（下の層の最初のパス）で切り抜いて、土台からはみ出さない
 *     under＝土台から下へ垂れる層。土台の「上の輪郭」より下だけに描く（hairFront.ts の frontCap で切り抜く。頭の上や横から飛び出さない）
 *   LayerKey … 層の名前の型
 *   ORDER_RULES … 守る決まり。[下の層, 上の層, 理由]
 */
export interface LayerDef {
  key: string;
  name: string;
  space: 'frame' | 'head' | 'hair' | 'part';
  lift: number;
  each?: boolean;
  clip?: 'face' | 'torso' | 'underHat';
  base?: 'hairBehind' | 'hairFront' | 'beardOut' | 'beard' | 'beardLip';
  under?: 'hairFront';
}

const defs = [
  // ── 頭と体のうしろ
  { key: 'hatBehind', name: '帽子のうしろ側（王冠の奥のふち。上へ出る髪のうしろに回る）', space: 'hair', lift: 2 },
  { key: 'hairBehind', name: 'うしろ髪（頭と体のうしろに下がる髪・しっぽ・おだんご）', space: 'hair', lift: 2, each: true, clip: 'underHat' },
  { key: 'hairBehindFlow', name: 'うしろ髪の毛束', space: 'hair', lift: 0.9, each: true, clip: 'underHat', base: 'hairBehind' },
  { key: 'hairTail', name: 'しっぽ（ポニーテール・ツインテール。頭の横へ下がる。帽子をかぶっても切らない）', space: 'hair', lift: 2, each: true },
  { key: 'wearBehind', name: '服のうしろ側（フード）', space: 'frame', lift: 2 },
  // ── 体
  { key: 'neck', name: '首', space: 'frame', lift: 1.6 },
  { key: 'beardNeck', name: 'ひげ（首にかかる分。首に貼る。服のうしろ）', space: 'frame', lift: 0 },
  { key: 'wearUnder', name: '中に着るもの（シャツ・インナー）', space: 'frame', lift: 0, each: true },
  { key: 'torso', name: '肩の紙（服の本体。首まわりを切りこんである）', space: 'frame', lift: 1.6 },
  { key: 'wearOn', name: '服の柄（肩の紙に貼る）', space: 'frame', lift: 0, clip: 'torso' },
  { key: 'wear', name: 'えり・ネクタイ・ひも（肩の紙の上に重ねる）', space: 'frame', lift: 1, each: true },
  { key: 'hairShoulder', name: '結んで前に下ろした髪（ひとつ結び・おさげ・三つ編み。耳と顔のうしろから出て、服の手前に下がる）', space: 'hair', lift: 1.6, each: true, clip: 'underHat' },
  // ── 顔
  { key: 'ears', name: '耳', space: 'head', lift: 1.2 },
  { key: 'hairOver', name: 'サイドの髪・肩にかかる髪（耳にかかり、服の手前に下がる。顔の紙のうしろ）', space: 'hair', lift: 1.6, each: true, clip: 'underHat' },
  { key: 'head', name: '輪郭（顔の紙）', space: 'head', lift: 1.7 },
  { key: 'hairShaved', name: '刈った髪（坊主・刈り上げ。頭の紙に貼る。頭の形で切り抜く）', space: 'head', lift: 0.3, clip: 'face' },
  { key: 'cheek', name: 'ほっぺ・しわ（顔の紙に付ける印。顔の紙の外へは出ない）', space: 'head', lift: 0, clip: 'face' },
  { key: 'mole', name: 'ほくろ（顔の紙に付ける点。顔の紙の外へは出ない）', space: 'head', lift: 0, clip: 'face' },
  { key: 'beardOut', name: 'ひげ（輪郭の外へ出る分）', space: 'head', lift: 1 },
  { key: 'beardOutFlow', name: 'ひげの毛束（輪郭の外へ出る分に重ねる）', space: 'head', lift: 0.5, each: true, base: 'beardOut' },
  { key: 'beard', name: 'ひげ（あご・ほお）', space: 'head', lift: 0.8, clip: 'face' },
  { key: 'beardFlow', name: 'ひげの毛束（あご・ほおに重ねる）', space: 'head', lift: 0.5, each: true, clip: 'face', base: 'beard' },
  { key: 'beardLip', name: '口ひげ', space: 'part', lift: 0.8 },
  { key: 'beardLipFlow', name: '口ひげの毛束', space: 'part', lift: 0.4, each: true, base: 'beardLip' },
  { key: 'mouth', name: '口', space: 'part', lift: 0.45 },
  { key: 'nose', name: '鼻', space: 'part', lift: 0.45 },
  { key: 'lensR', name: 'めがねのレンズの色（右）', space: 'part', lift: 0 },
  { key: 'lensL', name: 'めがねのレンズの色（左）', space: 'part', lift: 0 },
  { key: 'eyeR', name: '目（右）', space: 'part', lift: 0.3 },
  { key: 'eyeL', name: '目（左）', space: 'part', lift: 0.3 },
  { key: 'browR', name: '眉（右）', space: 'part', lift: 0.4 },
  { key: 'browL', name: '眉（左）', space: 'part', lift: 0.4 },
  // ── 顔の手前の髪
  { key: 'hairFill', name: '前髪の下敷き（生えぎわのすき間を埋める）', space: 'head', lift: 0, clip: 'underHat' },
  { key: 'hairFront', name: '前髪（土台）', space: 'hair', lift: 2, each: true, clip: 'underHat' },
  { key: 'hairFrontFlow', name: '前髪の毛束', space: 'hair', lift: 0.9, each: true, clip: 'underHat', base: 'hairFront' },
  { key: 'hairFrontFree', name: '前髪の毛先（土台から下へ垂れて、おでこにかかる。土台の上の輪郭からは出ない）', space: 'hair', lift: 1.1, each: true, clip: 'underHat', under: 'hairFront' },
  // ── 身につけるもの
  { key: 'earring', name: '耳かざり', space: 'head', lift: 0.6 },
  { key: 'glassesR', name: 'めがねの縁（右）', space: 'part', lift: 1 },
  { key: 'glassesL', name: 'めがねの縁（左）', space: 'part', lift: 1 },
  { key: 'bridge', name: 'めがねのブリッジ', space: 'head', lift: 1 },
  { key: 'hat', name: '帽子・髪かざり', space: 'hair', lift: 2, each: true },
] as const satisfies readonly LayerDef[];

export type LayerKey = (typeof defs)[number]['key'];
export const LAYERS: readonly (LayerDef & { key: LayerKey })[] = defs;

/** 守る決まり: [下の層, 上の層, 理由]。表の行を動かしても、これは崩さない */
export const ORDER_RULES: readonly (readonly [LayerKey, LayerKey, string])[] = [
  ['hairBehind', 'hairBehindFlow', '毛束は、髪の土台の上に重ねる'],
  ['hairBehindFlow', 'neck', 'うしろ髪は、首と体のうしろ'],
  ['hairBehindFlow', 'hairTail', 'しっぽは、うしろ髪の面の手前'],
  ['hairTail', 'neck', 'しっぽは、首と体のうしろ'],
  ['hatBehind', 'hairBehind', '帽子のうしろ側は、髪のうしろ（髪は、輪の中から上へ出る）'],
  ['hatBehind', 'neck', '帽子のうしろ側は、首と体のうしろ'],
  ['wearBehind', 'neck', 'フードは、首のうしろ'],
  ['neck', 'torso', '首は、肩の紙の切りこみから見える'],
  ['neck', 'beardNeck', '長いひげは、首を覆う（ひげと えりの間に、首を細く残さない）'],
  ['beardNeck', 'wearUnder', '首にかかる ひげは、服のうしろ（えりの中へ入る）'],
  ['beardNeck', 'torso', '首にかかる ひげは、肩の紙のうしろ'],
  ['wearUnder', 'torso', '中に着るものは、肩の紙の切りこみからのぞく'],
  ['torso', 'wearOn', '柄は、肩の紙に貼る'],
  ['wearOn', 'wear', 'えり・ネクタイは、柄の上'],
  ['wear', 'head', 'あごは、えりの手前'],
  ['wear', 'hairShoulder', '結んで前に下ろした髪は、服とえりの手前'],
  ['hairShoulder', 'ears', '結んで前に下ろした髪は、耳と顔のうしろから出る（顔にかからない）'],
  ['ears', 'head', '耳は、輪郭のうしろ'],
  ['hatBehind', 'head', '帽子のうしろ側は、頭のうしろ'],
  ['head', 'cheek', 'ほっぺ・しわは、顔の紙の上'],
  ['cheek', 'mole', 'ほくろは、ほっぺの印の上（ほっぺの色にしずまない）'],
  ['mole', 'beardOut', 'ほくろは、ひげの下（実物と同じく、ひげにかくれる）'],
  ['mole', 'mouth', 'ほくろは、口の下の層（置き場所の決まりで、口とは重ならない）'],
  ['cheek', 'beard', 'ひげは、ほっぺの印の上'],
  ['head', 'beardOut', '輪郭の外へ出るひげも、顔の紙の手前'],
  ['beardOut', 'beardOutFlow', '毛束は、ひげの土台の上に重ねる'],
  ['beardOutFlow', 'beard', 'あごの下へ出る分の毛束は、あごのひげの紙の下（あごの線で、毛束が ひと続きに見える）'],
  ['beard', 'beardFlow', '毛束は、ひげの土台の上に重ねる'],
  ['beardLip', 'beardLipFlow', '毛束は、口ひげの土台の上に重ねる'],
  ['beardOutFlow', 'mouth', '口は、ひげの手前'],
  ['beardFlow', 'mouth', '口は、あごひげの手前'],
  ['beardLipFlow', 'mouth', '口は、口ひげの手前'],
  ['beardLipFlow', 'nose', '鼻は、口ひげの手前'],
  ['lensR', 'eyeR', 'レンズの色は目の下（目がはっきり見える）'],
  ['lensL', 'eyeL', 'レンズの色は目の下（目がはっきり見える）'],
  ['eyeR', 'browR', '眉は、目の手前'],
  ['eyeL', 'browL', '眉は、目の手前'],
  ['head', 'hairShaved', '刈った髪は、頭の紙に貼る（頭からはみ出さない）'],
  ['hairShaved', 'hairFill', 'のせる髪（トップ）は、刈った髪の手前'],
  ['browR', 'hairFill', '前髪は、眉と目にかかる'],
  ['browL', 'hairFill', '前髪は、眉と目にかかる'],
  ['hairFill', 'hairFront', '下敷きは、前髪の土台の下'],
  ['hairFront', 'hairFrontFlow', '毛束は、髪の土台の上に重ねる'],
  ['hairFrontFlow', 'hairFrontFree', '毛先は、毛束の手前に垂れる'],
  ['wear', 'hairOver', '肩にかかる髪は、服とえりの手前'],
  ['ears', 'hairOver', 'サイドの髪は、耳にかかる'],
  ['hairOver', 'head', 'サイドの髪は、顔の紙のうしろ（顔の紙にのる髪は、前髪だけ。サイドの髪が、顔や前髪の上に出ない）'],
  ['hairOver', 'earring', '耳かざりは、髪の手前（選んだものが見える）'],
  ['hairOver', 'glassesR', 'めがねは、髪の手前（選んだものが見える）'],
  ['hairOver', 'glassesL', 'めがねは、髪の手前（選んだものが見える）'],
  ['eyeR', 'glassesR', 'めがねの縁は、目の手前'],
  ['eyeL', 'glassesL', 'めがねの縁は、目の手前'],
  ['glassesR', 'bridge', 'ブリッジは、左右の縁をつなぐ'],
  ['glassesL', 'bridge', 'ブリッジは、左右の縁をつなぐ'],
  ['bridge', 'hat', '帽子のつばは、めがねの手前'],
  ['earring', 'hat', '帽子は、いちばん手前'],
];
