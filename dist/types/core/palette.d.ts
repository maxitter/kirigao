/** 目・眉の黒い紙（写真の中の絵なので、テーマに関わらず同じ） */
export declare const INK = "#2B2725";
/** 白い紙（白目・歯・シャツ） */
export declare const WHITE = "#F6EFE0";
export declare const SKINS: readonly ['#F8E3CB', '#F5D7B6', '#F1CBA0', '#EBBE8C', '#E0AE7A', '#D19B67', '#BC8454', '#A06C44', '#865739', '#6E452E'];
export declare const SKIN_NAMES: readonly ['とても明るい', '明るい', 'やや明るい', 'ふつう', 'やや小麦色', '小麦色', '日焼け', '褐色', '濃い褐色', 'とても濃い褐色'];
/** 耳の中・しわなど、肌の上の一段暗い色 */
export declare const skinShade: (i: number) => string;
/** ほっぺの色 */
export declare const skinBlush: (i: number) => "#9C4636" | "#BF5B45" | "#DE8468";
/** 鼻の紙（肌より一段濃いテラコッタ） */
export declare const noseColor: (i: number) => string;
/** 口の紙（赤みのある茶） */
export declare const lipColor: (i: number) => string;
export declare const HAIRS: readonly ['#2F2B29', '#48352B', '#674835', '#8A6547', '#A87E56', '#BCA283', '#D8BA78', '#E6DABD', '#8B8883', '#CFCBC1', '#9A5038', '#C87943', '#D796A4', '#8472A6', '#56749E', '#6A937E'];
export declare const HAIR_NAMES: readonly ['黒', 'こげ茶', '茶色', '明るい茶色', 'キャラメル', 'ミルクティー', '金', 'プラチナ', 'グレー', 'シルバー', '赤茶', 'オレンジ', 'ピンク', 'むらさき', '青', '緑'];
/** 髪の奥（後ろ髪・影）の色 */
export declare const hairDeep: (i: number) => string;
/** 髪の上に重ねる紙（毛束）の色。暗い髪は少し明るく、明るい髪は少し暗く */
export declare const hairLayer: (i: number) => string;
/** 眉の色（暗い髪は墨、明るい髪は髪より少し暗く） */
export declare const browColor: (i: number) => string;
export declare const BGS: readonly ['#DDB59E', '#D0A6A2', '#A79EB6', '#8EA7BC', '#8FA892', '#A2AC76', '#D3BD74', '#D2A56F', '#DCCFB5', '#A8A59D', '#AD5E45', '#BF9439', '#48668B', '#76824F', '#324467', '#74363A'];
export declare const BG_NAMES: readonly ['もも', 'さくら', 'ふじ', 'そら', 'ミント', 'わかくさ', 'レモン', 'あんず', '生成り', 'グレー', 'コーラル', 'からし', '青', '緑', '紺', 'えんじ'];
/** 服・帽子の色 */
export declare const CLOTH: readonly ['#EFE6D2', '#2E2C2B', '#2F3F5E', '#96948E', '#C9B48F', '#74533C', '#A8503C', '#CC9895', '#C27A45', '#C9A040', '#6C7848', '#9BB39E', '#4C6C92', '#9CB3C5', '#877693', '#74363A'];
export declare const CLOTH_NAMES: readonly ['白', '黒', '紺', 'グレー', 'ベージュ', '茶色', '赤', 'ピンク', 'オレンジ', '黄色', '緑', 'ミント', '青', '水色', 'むらさき', 'えんじ'];
/** めがねの縁 */
export declare const FRAMES: readonly ['#2B2725', '#6A4631', '#BF9A52', '#A3A6AA', '#B5483C', '#2F3F5E', '#EFE6D2', '#D99AA0'];
export declare const FRAME_NAMES: readonly ['黒', '茶色', '金', '銀', '赤', '紺', '白', 'ピンク'];
/** Whether a color is light, to choose a mark that stands out on it. */
export declare function isLight(hexColor: string): boolean;
/** The colors of one face. */
export interface FaceColors {
    skin: string;
    hair: string;
    hat: string;
    wear: string;
    glasses: string;
    background: string;
}
/** The names that `colors` accepts. */
export declare const COLOR_KEYS: readonly ["skin", "hair", "hat", "wear", "glasses", "background"];
/** '#rgb'・'#rrggbb' を '#RRGGBB' にそろえる。色として読めなければ例外（SVG の中にそのまま入れるので、ほかの文字は通さない） */
export declare function hexColor(v: string): string;
/** 肌の色から、耳の中・ほっぺ・鼻・口の色を決める。指定した色のときは、明るさが近い肌の決まりを使う */
export declare function skinTones(i: number, custom?: string): {
    skin: string;
    shade: string;
    blush: string;
    nose: string;
    lip: string;
};
/** 髪の色から、奥の髪・毛束・眉の色を決める */
export declare function hairTones(i: number, custom?: string): {
    hair: string;
    deep: string;
    layer: string;
    brow: string;
};
