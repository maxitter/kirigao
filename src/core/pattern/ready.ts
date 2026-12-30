/**
 * 役割: 型紙の決まりで測った結果（置き場所・おさめ方）を、書き出しておいたデータ（readyData.ts）から読む。描く時に測らない。
 *   測るのは重い（1組に数ミリ秒〜数十ミリ秒）ので、はじめての組でも画面が引っかからないようにする。
 *   データは手で書かない。`pnpm fit`（tools/fit.mjs）が、決まりのとおりに測って書き出す。形・札・決まりを直したら流し直す（古いままなら tests/rules/ready.part.test.mjs が落ちる）
 * 入出力: ready(name, at, measure) → 書き出してある値。まだ書き出していない番号（足したばかりのパーツ）は、その場で measure() で測る
 *     name … どの決まりの結果か / at … 番号の並び（readyData.ts の size と同じ数）
 *     書き出した時に1度も起きなかった置き方（ways に印が無い）も、その場で測る（黙って、いつもの値にしない）
 *   measureLive(on, asked?) … true の間は、データを読まずにいつも測る。asked には、聞かれた番号の並びが渡る（書き出す道具と、点検だけが使う。先に描いてしまった後では例外になる）
 */
import { READY } from './readyData.ts';

/** 1つの決まりの結果: size = 番号ごとの数（書き出した時のパーツの数）/ none = 書いていない組の値 / at = いつもとちがう組だけ（番号を空白でつないだ名前 → 値） */
export interface ReadyTable<T> {
  readonly size: readonly number[];
  readonly none: T;
  /** 2つ目の番号ごとの、書き出してある置き方の印（3つ目からの 0・1 の並びを 2 進数と見た数の桁）。無ければ、全部書き出してある */
  readonly ways?: readonly number[];
  readonly at: Readonly<Record<string, T>>;
}

type Asked = (name: string, at: readonly number[]) => void;
let live = false;
let tell: Asked | undefined;
/** データを読んだことがあるか（読んだ値は、使う側がそれぞれ覚えている） */
let used = false;
export const measureLive = (on: boolean, asked?: Asked): void => {
  if (on && used) throw new Error('描いた後では、測り直せません（前に読んだ値が残っている）。新しいプロセスの最初に呼んでください');
  live = on;
  tell = asked;
};
/** 置き方（3つ目からの 0・1 の並び）の番号 */
export const wayOf = (at: readonly number[]): number => at.slice(2).reduce((n, v) => n * 2 + v, 0);

export function ready<K extends keyof typeof READY, T>(name: K, at: readonly number[], measure: () => T): T {
  const { size, none, ways, at: known } = READY[name] as unknown as ReadyTable<T>;
  tell?.(name, at);
  if (live || at.some((v, i) => v >= size[i]) || (ways && !((ways[at[1]] >> wayOf(at)) & 1))) return measure();
  used = true;
  const key = at.join(' ');
  return key in known ? known[key] : none;
}
