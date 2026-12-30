/**
 * 役割: <kirigao-editor for="…"> が、似顔絵の部品が後から置かれた・外された・id が替わったことに気づくための知らせ。
 * 入出力: waitFace(fn) → やめる関数。そのたびに fn() を呼ぶ / faceMoved() … 知らせる
 */
const waiting = new Set<() => void>();

export function waitFace(fn: () => void): () => void {
  waiting.add(fn);
  return () => waiting.delete(fn);
}

export function faceMoved() {
  for (const fn of [...waiting]) fn();
}
