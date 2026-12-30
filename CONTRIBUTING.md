# Contributing

[日本語](#日本語) · [Where each part lives / パーツごとの足す場所](#where-each-part-lives--パーツごとの足す場所)

Bug reports, new parts and better drawings are all welcome. For a larger change, open an issue first.

kirigao is free for noncommercial use, and commercial use is arranged with the author. By contributing, you confirm that the work is yours, and you agree that the author may offer it under [the same license](LICENSE) and under separate commercial terms.

## Setup

You need Node.js 22.18 or later and pnpm.

```sh
pnpm install
pnpm exec playwright-core install chromium   # once, for the browser tests
pnpm check && pnpm test:quick   # under a minute
pnpm test:browser               # the web components, in a headless Chromium (about 10 seconds)
pnpm build && pnpm demo         # http://localhost:4173/demo/
```

Commit `dist/` together with your source changes. People load it straight from GitHub.

## Adding a part

The full walkthrough is in Japanese, under [パーツを1つ足す](#パーツを1つ足す). In short:

1. **Draw it.** Add the name and the shape at the **end** of the lists in [the table below](#where-each-part-lives--パーツごとの足す場所), and raise the count in `src/core/parts.ts`. Never reorder or remove a kind: saved face codes point to these positions.
2. **Tag it.** Bangs, back hair, hats and beards describe themselves with tags (for example "ties back", "sits deep"). Never write another part's number. A missing tag is a type error.
3. **Name it in English** in `src/i18n.ts`, and add it to the lists in `src/core/random.ts` so that random faces can use it.
4. **Run `pnpm check`, then `pnpm fit`.** `fit` measures how the new part sits with every other one and writes `src/core/pattern/readyData.ts`.
5. **Run `pnpm test:part`** while you work on the shape. Then run `pnpm check:part front 36` (kind and number), which paints only the faces that use your part, in about a minute. Before you hand it over, run `pnpm test:quick`, `pnpm test:pair` and `pnpm test`. If a drawing rule fails, change the drawing, not the test.
6. **Look at it** with `pnpm build && pnpm demo`. The rules, and a list of things only a person can judge, are in [docs/DESIGN.md](docs/DESIGN.md).

## Changing an existing drawing

Run `pnpm fit` if the shape of hair, a hat or clothes changed. `golden` will list the faces that changed, and `pictures` the parts. Look at them, then record the new drawings:

```sh
UPDATE_GOLDEN=1 node --test tests/golden.test.mjs
UPDATE_TALLY=1 node --test tests/pictures.test.mjs
```

---

## Where each part lives / パーツごとの足す場所

Paths are under `src/core/`. A forgotten row stops at `pnpm check` or `pnpm test:part`, except where marked ⚠. / 場所は `src/core/` の中。書き忘れは `pnpm check` か `pnpm test:part` で止まる。⚠ だけは、忘れても止まらない。

| Part / 種類 | Names / 名前の一覧 | Shape / 形 | Tags and extras / 札・ほかに要る物 |
|---|---|---|---|
| Bangs / 前髪 | `FRONT_NAMES`（`hairFront.ts`） | 土台は `front()` の `case`。重ねる毛束は `FRONT`（`hairFlow/cap.ts`・土台の中）と `FREE`（`hairFlow/free.ts`・おでこへ垂れる分）。無ければ `[]`。頭の上に立つはね毛には、紙に `tuft: true`、`TUFTS`（`hairFront.ts`）に形と、おだんごをよける角度 | `WORN_FRONTS`・`FRONT_ENDS`。立つ毛は `STAND_ROWS`、おでこを出す髪は `HAIRLINES`、刈った髪は `SHAVED_OF`（`hairFront.ts`） |
| Back hair / うしろ髪 | `BACK_NAMES`（`hairBack.ts`） | `hairBack/` の、近い仲間の表（`NAPES`・`BOBS`・`LONGS`・`TUCKS`・`TAILS`・`HALVES`・`BUNS`・`BRAIDS`・`AFRO`・`CURLY`） | `BACK_SIDES`・`WORN_BACKS`。頭の上の玉は `BALLS`（`hairBack/buns.ts`） |
| Hats / かぶり物 | `HAT_NAMES`（`hats.ts`） | `hat()` の `case` | `HAT_SITS`・`HAT_ON_TOP`。`hatY`・`bareLift`・`bareFront`・`overEars`・`inner`（輪の奥のふち）は `hats.ts` の冒頭に説明。髪に留めるかざりは `spec.ts` の `views` に、寄った範囲。ほかの小さな飾りも、小さく見えるなら同じ所に足す ⚠ |
| Glasses / めがね | `GLASSES_NAMES`（`details/glasses.ts`） | `glasses()` の `case`。原点はレンズの中心、+x は鼻から遠い側 | 同じファイルの `BRIDGES`・`HINGES` |
| Beards / ひげ | `BEARD_NAMES`（`details/beardTable.ts`） | `details/beard.ts` から、種類ごとの形のファイルへ。口ひげの形は `details/stache.ts` の `stacheLip` に描く（口・鼻・めがねをよける高さは、そこから測る） | `BEARD_CARDS`。口ひげがあるなら `lip: true` |
| Clothes / 服 | `WEAR_NAMES`（`wear/names.ts`） | 近い仲間の表（`PLAIN_WEARS`・`SHIRTS`・`KNITS`・`JACKETS`・`NECK_WRAP_WEARS`・`HOOD`） | 首を包むなら `wrap: true` を返す。フードのある2着目を足す時は、フードのテスト（`tests/rules/wear-hood-*`）の対象にも加える |
| Face shapes / 輪郭 | `SHAPE_NAMES`（`base.ts`） | `JAWS`（同じファイル）。[線, あごの高さ] | なし |
| Ears / 耳 | `EAR_NAMES`（`base.ts`） | 同じファイルの、耳の形 | なし |
| Eyes, brows, noses, mouths / 目・まゆ・鼻・口 | `EYE_NAMES`・`BROW_NAMES`・`NOSE_NAMES`・`MOUTH_NAMES`（`features.ts`） | `eye()`・`brow()`・`nose()`・`mouth()` の `case`。原点は中心 | なし（大きさは形から測る） |
| Earrings, moles, wrinkles, blush / 耳かざり・ほくろ・しわ・ほっぺ | `EARRING_NAMES`・`MOLE_NAMES`・`LINE_NAMES`・`CHEEK_NAMES` | `details/` の `earring.ts`・`mole.ts`・`lines.ts`・`cheek.ts` | なし |
| Colors / 色 | `SKIN_NAMES`・`HAIR_NAMES`・`BG_NAMES`・`CLOTH_NAMES`・`FRAME_NAMES`（`palette.ts`） | `SKINS`・`HAIRS`・`BGS`・`CLOTH`・`FRAMES` | 布の色は、服とかぶり物の両方の数（`wearColor`・`hatColor`）を増やす |

---

## 日本語

不具合の報告、新しいパーツ、絵の改善を歓迎します。大きな変更は、先に issue で相談してください。

kirigao は、商用でなければ自由に使え、商用は作者と相談する形です。変更を送ると、それが自分で作った物であること、作者がそれを[同じライセンス](LICENSE)と、別に決める商用の条件の両方で提供してよいことに、同意したことになります。

準備のコマンドは、上の [Setup](#setup) と同じです。`dist/` は、ソースの変更と一緒にコミットしてください。GitHub から直接読み込んで使う人がいるためです。

### パーツを1つ足す

どの種類も、手順は同じです。足す場所だけが、[上の表](#where-each-part-lives--パーツごとの足す場所)のとおりにちがいます。
例は、前髪「アーチ前髪」とかぶり物「シルクハット」です。この手順は、実際にこの2つを足して確かめました。

はじめに [docs/DESIGN.md](docs/DESIGN.md) の、足す種類の決まりを読んでください。

**1. 数と名前を足す。**
`src/core/parts.ts` の数を1つ増やし（`['front', 36]` → `37`）、名前の一覧の**いちばん後ろ**に名前を足します。
並べ替えや削除はしないでください。保存済みの顔の符号は、この位置を指しています。

**2. 形を描く。**
`switch` に `case` を足すか、番号の表に1行足します。番号は、名前の一覧の何番目か（0から）です。
形は、いちばん近い今のパーツを写して、そこから変えるのが早道です。右半分だけ描いて左右に返す道具（`sym`・`flip`）があります。
2つ以上のパーツで似た形を使っても、相手の番号とは比べないでください。
1つの関数の中で自分の番号と比べる時（`kind === 13` など）は、`tests/rules/no-pair-numbers.part.test.mjs` の `ALLOWED` に、理由を書いて足します。

**3. 札を書く。**
札は、そのパーツの性質の名前です。前髪なら「ぼうしの下でどうするか」「横がどう終わるか」。
意味と選び方は [docs/DESIGN.md](docs/DESIGN.md) にあります。書き忘れた表は、手順6の `pnpm check` が教えてくれます。
前髪・うしろ髪・かぶり物は `tests/rules/lib/hairTags.mjs` の `TAGS`、服・目・鼻・口は `tests/rules/lib/face-tags.mjs` にも1行足します。テストの札が、どの決まりで調べるかを決めます。

**4. 英語の名前を付ける。**
`src/i18n.ts` に1行足します（`シルクハット: 'Top hat',`）。ほかのパーツと同じ英語は使えません。

**5. 「おまかせの顔」に出す。**
おまかせは `src/core/random.ts` が作ります。前髪・うしろ髪・耳・まゆ・鼻・口は、出す番号の一覧です。同じ番号を2回書くと、2倍出ます。
**足し忘れると、選ぶ画面には出るのに、おまかせには1度も出ません。** `tests/rules/random-reach.part.test.mjs` が、これを見つけます。
わざと出さない物は、同じテストの `LEFT_OUT` と、`tests/randomFaces.test.mjs` の `rare` に番号を足します。
うしろ髪は、`SHORTS`・`LONGS`・`ANY` の、似合う長さの一覧に足します。前髪の札 `suits` を書くと、似合う長さのうしろ髪と組みます。
かぶり物・めがね・ひげ・目・服・色は、数から自動で出ます。

**6. 型を調べて、置き場所を測る。**

```sh
pnpm check   # 札と名前の書き忘れが、ここで出る
pnpm fit     # 数秒。src/core/pattern/readyData.ts が書き変わる
```

`pnpm fit` は、新しいパーツをほかの全部と合わせ、「前髪を見せるか」「かざりをどこに置くか」を測って書き出します。形か札を直すたびに、流し直してください。忘れると `tests/rules/ready.part.test.mjs` が落ちます。

**7. 1つだけで決まりどおりか、調べる。**

```sh
pnpm test:part            # 1〜2分
pnpm check:part front 36  # 約1分。種類の名前と番号（番号を省くと、いちばん後ろの1つ）
pnpm test:quick           # 1分以内
```

`check:part` は、そのパーツが出てくる顔だけを実際に描いて見ます。ほかのパーツの、どの2つとの重なりも1度は入ります（目の高さなどのつまみは、両はしと真ん中。色は形に効かないので数えません）。種類がいくら増えても、見る量は掛け算では増えません。
落ちたら、題名が破った決まりです。**テストではなく、形を直してください。** 手順を試した時は、次の所でつまずきました。

| 落ちた題名 | わけ | 直し方 |
|---|---|---|
| 前髪の見分け | 前からある前髪と似すぎ | 形をはっきり変える |
| 帽子のまっすぐな横線 | 山のてっぺんが平ら | 弧にする |
| 枠の上で切れる | 山が高すぎ | 低くする |

**8. 目で見る。**
`pnpm build && pnpm demo` で開き、[人の目で見る項目](docs/DESIGN.md#8-人の目で見る項目)を見ます。選ぶ画面のタイルは自動で増えます。髪かざりのような小さな物だけは、`src/core/spec.ts` の `views` に、寄って写す範囲を足します（⚠）。

**9. ほかのパーツと合わせて、全部調べる。**

```sh
pnpm test:pair    # 数分
pnpm test         # 数分〜十数分
```

7が通っても、ここで落ちることがあります。その時も、形を直します。点検した量の控え（`tests/tally.*.json`）は、前からあるパーツの分だけを比べます。パーツを足しただけなら変わりません。落ちたら、前からある点検を減らしています。

`V1`〜`V12` の違反や、同じに見えるタイルが出たら、絵を直します。違反の行に足した番号が無ければ、前からあった不具合です。issue で知らせてください。

**10. 仕上げる。**

- `tests/golden.test.mjs` と `tests/pictures.test.mjs` は**変わらない**はずです。`golden` は見本と控えの224人、`pictures` はパーツの全種類と、髪・かぶり物の2つずつの組を見ています。落ちたら、いまある絵を変えてしまっています。わざと変えた時だけ、目で見てから、控えを作り直します（上の [Changing an existing drawing](#changing-an-existing-drawing)）
- `pnpm build` をして、`dist/` も一緒にコミットする
- `CHANGELOG.md` に1行書く。数から自動で出る種類や `random.ts` を変えると、同じ乱数から出る顔も変わる。それも書く

### 前髪・うしろ髪の37種類目から

短い符号（`f2`）は、1つのパーツに36種類までです。前髪とうしろ髪は、もう36種類あります。
37種類目からも足せますが、使った顔の符号は長い `f3` になります（[Face codes](docs/ARCHITECTURE.md#face-codes)）。
保存する欄は、長い符号（いまは66文字）が入る長さにしておいてください。

### 髪型のセットと、見本の顔

足さなくても動きます。足したい時だけ、次の所に書きます。

- **セット**（前髪とうしろ髪を1回で選ぶ札）: `src/core/hairSets.ts` の `HAIR_SETS`。英語の名前も要る。1行4つの並びなので、`tests/hairSets.test.mjs` が数を決めている
- **見本の顔**: `src/core/presets.ts`。24人で固定。ふつうは足さない
