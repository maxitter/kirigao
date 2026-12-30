/**
 * 役割: 外へ出すデータ（一覧・色・配色）を、中の入れ子まで書き替えられなくする。並べ替えや書き替えで、符号や絵が変わらないようにするため。
 * 入出力: freeze(物) → 同じ物（凍結ずみ）
 */
export function freeze<T>(v: T): T {
  if (typeof v !== 'object' || v === null || Object.isFrozen(v)) return v;
  Object.values(v).forEach(freeze);
  return Object.freeze(v);
}
