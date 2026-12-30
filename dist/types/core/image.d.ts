/**
 * 役割: 絵の中に入れる画像を、data URL にする。<img> や保存したファイルの中の SVG は、外の URL の画像を読めないため。
 * 入出力: inlineImage(url) → Promise<data URL>（data URL はそのまま返す。読めなければ例外）
 */
/** Loads an image as a data URL, for the `grain` of `faceDataUrl`. */
export declare function inlineImage(url: string): Promise<string>;
