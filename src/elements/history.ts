/**
 * 役割: 作っている途中の顔と、その履歴（戻す・やり直す）。画面を持たない小さな置き場（Node でも動く）。
 *   決定1回＝履歴1件（最大 50）。つまみ・色を動かしている間は preview で見た目だけ替え、settle で1件にまとめる。
 * 入出力: createHistory(initial, max?) → History
 *   now: 決まっている物 / shown: 見せる物（途中を含む）/ canUndo・canRedo
 *   commit(next) … 決める。同じ物なら何もしない（false）/ preview(next) … 見た目だけ。変わったら true
 *   settle() … 途中の物を決める。元と同じなら履歴は増えない（false）/ undo()・redo() … 動いたら true
 *   replace(look) … 外から入れ替える（履歴は空になる）。いま見せている物（途中を含む）と同じなら何もしない（false）
 *   sameLook(a, b) … 見た目が同じか
 */
import { faceId, type Face } from '../core/code.ts';
import { COLOR_KEYS, type FaceColors } from '../core/palette.ts';

export interface Look {
  readonly face: Face;
  readonly colors: Readonly<Partial<FaceColors>>;
}

export const sameLook = (a: Look, b: Look): boolean => a === b || (faceId(a.face) === faceId(b.face) && COLOR_KEYS.every((k) => a.colors[k] === b.colors[k]));

export interface History {
  readonly now: Look;
  readonly shown: Look;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  commit(next: Look): boolean;
  preview(next: Look): boolean;
  settle(): boolean;
  undo(): boolean;
  redo(): boolean;
  replace(look: Look): boolean;
}

export function createHistory(initial: Look, max = 50): History {
  let past: Look[] = [];
  let future: Look[] = [];
  let now = initial;
  let draft: Look | null = null;

  const commit = (next: Look) => {
    draft = null;
    if (sameLook(next, now)) return false;
    past = [...past.slice(1 - max), now];
    future = [];
    now = next;
    return true;
  };
  const settle = () => (draft ? commit(draft) : false);

  return {
    get now() {
      return now;
    },
    get shown() {
      return draft ?? now;
    },
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    commit,
    preview: (next) => {
      if (sameLook(next, draft ?? now)) return false;
      draft = next;
      return true;
    },
    settle,
    undo: () => {
      settle();
      const prev = past.at(-1);
      if (!prev) return false;
      past = past.slice(0, -1);
      future = [now, ...future];
      now = prev;
      return true;
    },
    redo: () => {
      settle();
      const [next, ...rest] = future;
      if (!next) return false;
      future = rest;
      past = [...past, now];
      now = next;
      return true;
    },
    replace: (look) => {
      if (sameLook(look, draft ?? now)) return false;
      [past, future, draft, now] = [[], [], null, look];
      return true;
    },
  };
}
