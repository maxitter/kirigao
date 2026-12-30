/**
 * 役割: 同じ引数なら、前に作った結果をそのまま返す（純粋な関数の使い回し）。
 *   似顔絵は、同じパーツ（同じ髪型と髪の色など）を、タイルの数だけ何度も組み立てる。1回作った物を使い回すと、組み立ては最初の1回だけになる。
 * 入出力: memo(fn, cap?) → fn と同じ形の関数
 *   引数: どんな値でもよい。「同じ引数」とは、数が同じで、1つずつが同じ値（数と文字列は別。オブジェクトは中身ではなく「同じ物か」）であること
 *   返す値: 覚えている間は、同じ引数に同じ物（同じ配列・同じオブジェクト）を返す。受け取った側は書き換えない
 *   cap: 覚えておく件数の上限（既定 400。超えたら全部捨てて覚え直す。捨てても結果の中身は同じで、作り直すだけ）
 */
const DONE = Symbol('done');
type Node = Map<unknown, unknown>;

export function memo<A extends readonly unknown[], R>(fn: (...args: A) => R, cap = 400): (...args: A) => R {
  let root: Node = new Map();
  let size = 0;
  // 引数の数 → 1つ目 → 2つ目 … とたどった先に、結果を置く
  const walk = (args: A): Node => {
    let node = root;
    for (let i = -1; i < args.length; i++) {
      const key = i < 0 ? args.length : args[i];
      let next = node.get(key) as Node | undefined;
      if (!next) {
        next = new Map();
        node.set(key, next);
      }
      node = next;
    }
    return node;
  };
  return (...args: A): R => {
    let node = walk(args);
    if (node.has(DONE)) return node.get(DONE) as R;
    let made: R;
    try {
      made = fn(...args);
    } catch (e) {
      // 結果の無い枝を残さない（例外が続いても、覚える量が上限を超えない）
      root = new Map();
      size = 0;
      throw e;
    }
    if (size >= cap) {
      root = new Map();
      size = 0;
      node = walk(args);
    }
    node.set(DONE, made);
    size++;
    return made;
  };
}
