/**
 * 役割: 絵の中に入れる画像を、data URL にする。<img> や保存したファイルの中の SVG は、外の URL の画像を読めないため。
 * 入出力: inlineImage(url) → Promise<data URL>（data URL はそのまま返す。読めなければ例外）
 */
/** Loads an image as a data URL, for the `grain` of `faceDataUrl`. */
export async function inlineImage(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`kirigao: could not load ${url} (${res.status})`);
  const type = res.headers.get('content-type')?.split(';')[0] || 'image/png';
  const bytes = new Uint8Array(await res.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(text)}`;
}
