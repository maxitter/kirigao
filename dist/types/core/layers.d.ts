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
declare const defs: readonly [{
    readonly key: 'hatBehind';
    readonly name: '帽子のうしろ側（王冠の奥のふち。上へ出る髪のうしろに回る）';
    readonly space: 'hair';
    readonly lift: 2;
}, {
    readonly key: 'hairBehind';
    readonly name: 'うしろ髪（頭と体のうしろに下がる髪・しっぽ・おだんご）';
    readonly space: 'hair';
    readonly lift: 2;
    readonly each: true;
    readonly clip: 'underHat';
}, {
    readonly key: 'hairBehindFlow';
    readonly name: 'うしろ髪の毛束';
    readonly space: 'hair';
    readonly lift: 0.9;
    readonly each: true;
    readonly clip: 'underHat';
    readonly base: 'hairBehind';
}, {
    readonly key: 'hairTail';
    readonly name: 'しっぽ（ポニーテール・ツインテール。頭の横へ下がる。帽子をかぶっても切らない）';
    readonly space: 'hair';
    readonly lift: 2;
    readonly each: true;
}, {
    readonly key: 'wearBehind';
    readonly name: '服のうしろ側（フード）';
    readonly space: 'frame';
    readonly lift: 2;
}, {
    readonly key: 'neck';
    readonly name: '首';
    readonly space: 'frame';
    readonly lift: 1.6;
}, {
    readonly key: 'beardNeck';
    readonly name: 'ひげ（首にかかる分。首に貼る。服のうしろ）';
    readonly space: 'frame';
    readonly lift: 0;
}, {
    readonly key: 'wearUnder';
    readonly name: '中に着るもの（シャツ・インナー）';
    readonly space: 'frame';
    readonly lift: 0;
    readonly each: true;
}, {
    readonly key: 'torso';
    readonly name: '肩の紙（服の本体。首まわりを切りこんである）';
    readonly space: 'frame';
    readonly lift: 1.6;
}, {
    readonly key: 'wearOn';
    readonly name: '服の柄（肩の紙に貼る）';
    readonly space: 'frame';
    readonly lift: 0;
    readonly clip: 'torso';
}, {
    readonly key: 'wear';
    readonly name: 'えり・ネクタイ・ひも（肩の紙の上に重ねる）';
    readonly space: 'frame';
    readonly lift: 1;
    readonly each: true;
}, {
    readonly key: 'hairShoulder';
    readonly name: '結んで前に下ろした髪（ひとつ結び・おさげ・三つ編み。耳と顔のうしろから出て、服の手前に下がる）';
    readonly space: 'hair';
    readonly lift: 1.6;
    readonly each: true;
    readonly clip: 'underHat';
}, {
    readonly key: 'ears';
    readonly name: '耳';
    readonly space: 'head';
    readonly lift: 1.2;
}, {
    readonly key: 'hairOver';
    readonly name: 'サイドの髪・肩にかかる髪（耳にかかり、服の手前に下がる。顔の紙のうしろ）';
    readonly space: 'hair';
    readonly lift: 1.6;
    readonly each: true;
    readonly clip: 'underHat';
}, {
    readonly key: 'head';
    readonly name: '輪郭（顔の紙）';
    readonly space: 'head';
    readonly lift: 1.7;
}, {
    readonly key: 'hairShaved';
    readonly name: '刈った髪（坊主・刈り上げ。頭の紙に貼る。頭の形で切り抜く）';
    readonly space: 'head';
    readonly lift: 0.3;
    readonly clip: 'face';
}, {
    readonly key: 'cheek';
    readonly name: 'ほっぺ・しわ（顔の紙に付ける印。顔の紙の外へは出ない）';
    readonly space: 'head';
    readonly lift: 0;
    readonly clip: 'face';
}, {
    readonly key: 'mole';
    readonly name: 'ほくろ（顔の紙に付ける点。顔の紙の外へは出ない）';
    readonly space: 'head';
    readonly lift: 0;
    readonly clip: 'face';
}, {
    readonly key: 'beardOut';
    readonly name: 'ひげ（輪郭の外へ出る分）';
    readonly space: 'head';
    readonly lift: 1;
}, {
    readonly key: 'beardOutFlow';
    readonly name: 'ひげの毛束（輪郭の外へ出る分に重ねる）';
    readonly space: 'head';
    readonly lift: 0.5;
    readonly each: true;
    readonly base: 'beardOut';
}, {
    readonly key: 'beard';
    readonly name: 'ひげ（あご・ほお）';
    readonly space: 'head';
    readonly lift: 0.8;
    readonly clip: 'face';
}, {
    readonly key: 'beardFlow';
    readonly name: 'ひげの毛束（あご・ほおに重ねる）';
    readonly space: 'head';
    readonly lift: 0.5;
    readonly each: true;
    readonly clip: 'face';
    readonly base: 'beard';
}, {
    readonly key: 'beardLip';
    readonly name: '口ひげ';
    readonly space: 'part';
    readonly lift: 0.8;
}, {
    readonly key: 'beardLipFlow';
    readonly name: '口ひげの毛束';
    readonly space: 'part';
    readonly lift: 0.4;
    readonly each: true;
    readonly base: 'beardLip';
}, {
    readonly key: 'mouth';
    readonly name: '口';
    readonly space: 'part';
    readonly lift: 0.45;
}, {
    readonly key: 'nose';
    readonly name: '鼻';
    readonly space: 'part';
    readonly lift: 0.45;
}, {
    readonly key: 'lensR';
    readonly name: 'めがねのレンズの色（右）';
    readonly space: 'part';
    readonly lift: 0;
}, {
    readonly key: 'lensL';
    readonly name: 'めがねのレンズの色（左）';
    readonly space: 'part';
    readonly lift: 0;
}, {
    readonly key: 'eyeR';
    readonly name: '目（右）';
    readonly space: 'part';
    readonly lift: 0.3;
}, {
    readonly key: 'eyeL';
    readonly name: '目（左）';
    readonly space: 'part';
    readonly lift: 0.3;
}, {
    readonly key: 'browR';
    readonly name: '眉（右）';
    readonly space: 'part';
    readonly lift: 0.4;
}, {
    readonly key: 'browL';
    readonly name: '眉（左）';
    readonly space: 'part';
    readonly lift: 0.4;
}, {
    readonly key: 'hairFill';
    readonly name: '前髪の下敷き（生えぎわのすき間を埋める）';
    readonly space: 'head';
    readonly lift: 0;
    readonly clip: 'underHat';
}, {
    readonly key: 'hairFront';
    readonly name: '前髪（土台）';
    readonly space: 'hair';
    readonly lift: 2;
    readonly each: true;
    readonly clip: 'underHat';
}, {
    readonly key: 'hairFrontFlow';
    readonly name: '前髪の毛束';
    readonly space: 'hair';
    readonly lift: 0.9;
    readonly each: true;
    readonly clip: 'underHat';
    readonly base: 'hairFront';
}, {
    readonly key: 'hairFrontFree';
    readonly name: '前髪の毛先（土台から下へ垂れて、おでこにかかる。土台の上の輪郭からは出ない）';
    readonly space: 'hair';
    readonly lift: 1.1;
    readonly each: true;
    readonly clip: 'underHat';
    readonly under: 'hairFront';
}, {
    readonly key: 'earring';
    readonly name: '耳かざり';
    readonly space: 'head';
    readonly lift: 0.6;
}, {
    readonly key: 'glassesR';
    readonly name: 'めがねの縁（右）';
    readonly space: 'part';
    readonly lift: 1;
}, {
    readonly key: 'glassesL';
    readonly name: 'めがねの縁（左）';
    readonly space: 'part';
    readonly lift: 1;
}, {
    readonly key: 'bridge';
    readonly name: 'めがねのブリッジ';
    readonly space: 'head';
    readonly lift: 1;
}, {
    readonly key: 'hat';
    readonly name: '帽子・髪かざり';
    readonly space: 'hair';
    readonly lift: 2;
    readonly each: true;
}];
export type LayerKey = (typeof defs)[number]['key'];
export declare const LAYERS: readonly (LayerDef & {
    key: LayerKey;
})[];
/** 守る決まり: [下の層, 上の層, 理由]。表の行を動かしても、これは崩さない */
export declare const ORDER_RULES: readonly (readonly [LayerKey, LayerKey, string])[];
export {};
