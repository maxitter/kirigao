/**
 * 役割: SVG の文字列を、画像のファイル（Blob）にする（ブラウザだけ）。
 * 入出力: svgBlob(svg, type) → Promise<Blob>（type は image/png・image/jpeg・image/webp・image/svg+xml。ブラウザが書き出せない形式は例外）
 */
export async function svgBlob(svg: string, type: string): Promise<Blob> {
  const source = new Blob([svg], { type: 'image/svg+xml' });
  if (type === 'image/svg+xml') return source;
  const url = URL.createObjectURL(source);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return await new Promise((ok, no) => canvas.toBlob((b) => (b?.type === type ? ok(b) : no(new Error(`kirigao: this browser cannot write ${type}`))), type));
  } finally {
    URL.revokeObjectURL(url);
  }
}
