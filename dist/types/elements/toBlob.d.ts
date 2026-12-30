/**
 * 役割: SVG の文字列を、画像のファイル（Blob）にする（ブラウザだけ）。
 * 入出力: svgBlob(svg, type) → Promise<Blob>（type は image/png・image/jpeg・image/webp・image/svg+xml。ブラウザが書き出せない形式は例外）
 */
export declare function svgBlob(svg: string, type: string): Promise<Blob>;
