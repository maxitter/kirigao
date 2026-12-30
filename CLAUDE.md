# kirigao

切り紙ふうの似顔絵を SVG で作る、依存ゼロのライブラリ。

## 動かす

- `pnpm install` → `pnpm demo`（デモと部品。先に `pnpm build`）
- `pnpm check`（型）・`pnpm test:quick`（1分以内）・`pnpm test:part`（形の決まりを、パーツ1つずつ。1〜2分。絵を足す・直すたびに流す）・`pnpm check:part 種類 番号`（足した・直したパーツ1つが出てくる組だけの点検。約1分）・`pnpm test:pair`（組で見る決まり）・`pnpm test:browser`（部品を画面なしの Chromium で。約10秒。`src/elements` を直したら流す）・`pnpm test`（`test:browser`・`test:consumer` のほか全部。数分かかる）
- テストは Node.js 22.18 以上で、ビルドせずに動く。配布物を使う物（`tests/readme.test.mjs`・`test:browser`・`test:consumer`）だけは、先に `pnpm build`

## 地図

- `src/index.ts` 外から使う入口 / `src/core/` 絵を作る純粋な関数とデータ / `src/elements/` 画面の部品 / `src/i18n.ts` 英語の名前 / `src/audit/` テスト用の点検
- くわしくは `docs/ARCHITECTURE.md`。絵の決まりは `docs/DESIGN.md`。パーツの足し方は `CONTRIBUTING.md`
- 使う人が読む文書は3つ（どれも日英）: `README`（表紙）/ `docs/GUIDE`（使い方。やりたい事ごとの手順）/ `docs/API`（早見表）。載せる絵は `docs/images/` で、`pnpm docs:art` で撮り直す（デモの場面と配布物から。先に `pnpm build`）

## 守ること

- **パーツは一覧の後ろに足すだけ**。並べ替え・削除をすると、保存済みの符号の顔が変わる
- 絵を変えない変更では `tests/golden.test.mjs` が通ること。わざと変えたときだけ、変わった顔を見てから控えを作り直す
- 実行時の依存を足さない。import は拡張子つき（`./x.ts`）。enum・namespace など、型を消すだけで動かない書き方は使わない
- `src/core/` は画面（DOM）にも Node.js のモジュールにも依存しない
- 入出力を変えたら、ファイル冒頭のコメントも直す。公開している物を変えたら、README・docs/GUIDE・docs/API の該当する所を、日本語（`.ja.md`）と英語の両方で直す。コード例は日英で同じにする（`tests/readme.test.mjs` が、コード例が動くこと・日英のそろい・リンク切れを見る。HTML の例は `pnpm test:browser` で動かす）。デモの見た目を変えたら `pnpm docs:art` で絵も撮り直す
- `dist/` はコミットする（GitHub からそのまま使えるように）。`src/` を変えたら `pnpm build` の結果も入れる
