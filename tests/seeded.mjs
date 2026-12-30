/**
 * 役割: （テスト用）文字列から、いつも同じ乱数の列を作る。毎回同じ顔ぶれで点検するために使う。
 * 入出力: seeded(text) → 0 以上 1 未満を返す関数（同じ text なら、同じ順に同じ値）
 */
export function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
