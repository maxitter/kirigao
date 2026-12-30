# API 早見表

関数・オプション・属性の一覧です。手順とコード例は [使い方ガイド](GUIDE.ja.md) にあります。

[English](API.md) · [使い方ガイド](GUIDE.ja.md) · [README](../README.ja.md)

- [関数](#関数)
- [オプション](#オプション)
- [パーツ](#パーツ)
- [`<kirigao-face>`](#kirigao-face)
- [`<kirigao-editor>`](#kirigao-editor)
- [色](#色)
- [紙の質感](#紙の質感)
- [顔の符号](#顔の符号)
- [正しくない値を渡したとき](#正しくない値を渡したとき)
- [エディタを自作する](#エディタを自作する)

## 関数

```js
import { faceSvg, randomFace } from 'kirigao';

const svg = faceSvg(randomFace(), { size: 240 });
```

script タグで読み込んだときは、同じ関数が `kirigao.randomFace()` のように `kirigao` に入っています。

顔は、符号（`'f2…'`）、`Face`、必要なパーツだけ（`{ front: 5, back: 7, glasses: 1 }`）のどれでも渡せます。省いたパーツは標準になります。

| 関数 | 返す物 |
|---|---|
| `faceSvg(face, options?)` | SVG の文字列 |
| `faceDataUrl(face, options?)` | `<img src>` や CSS の `url()` に使える data URL |
| `randomFace(rand?)` | おまかせの顔 |
| `randomFaces(count, { avoid?, rand? }?)` | 並べても、同じ人や似た人がいるように見えない顔の配列。`avoid` に、もう並んでいる顔を渡せる |
| `presetFace(n)` | 見本の顔24人のうちの1人（`0`〜`23`） |
| `toCode(face)` / `fromCode(code)` | 符号 / 顔（読めない符号は `null`） |
| `toFace(face)` | 全部のパーツがそろった `Face`（読めない符号は例外） |
| `partName(part, n, lang?)` | パーツの名前（`'en'` か `'ja'`）。位置・大きさと、範囲の外の番号には、空の文字 |
| `describeFace(face, lang?)` | 顔のようすを言葉にした文（画像の代わりの文に） |
| `countOf(part)` | パーツの種類の数 |
| `paletteColors(face, palette)` | 配色に合わせた、その顔の色（下の「[色](#色)」） |
| `inlineImage(url)` | 画像を data URL にする（`Promise`。下の「[紙の質感](#紙の質感)」） |
| `faceArt(face, options?)` | 層ごとの図形と色のデータ（自分で描き出すとき） |

## オプション

`faceSvg` と `faceDataUrl` に渡せます。

| オプション | 既定 | 働き |
|---|---|---|
| `size` | `240` | 横の px |
| `view` | `'portrait'` | `'portrait'`、`'closeup'`（小さいアイコン向き）、`'bust'`（胸まで）、または `viewBox` の文字列 |
| `colors` | | 好きな色（下の「[色](#色)」） |
| `background` | `true` | `false` で背景を透明にする |
| `blink` | `false` | 目をとじる |
| `title` | | 読み上げの名前。省くと飾りの絵として扱う |
| `fluid` | `false` | `width`・`height` を書かず、置いた場所の大きさに合わせる |
| `grain` | | 紙の質感の画像の URL（`assets/paper-grain.png` など）。画面にではなく、髪・顔・服の紙1枚ごとに貼ります |
| `layers` | `false` | 紙の層ごとに `<g data-layer="…">` で包む（自分で動きを付けるとき）（例: [layers.html](../examples/layers.html)） |
| `id` | 毎回ちがう（`faceDataUrl` では `k`） | SVG の中の ID の接頭辞。1つのページの中で、絵ごとに変える |

サーバーで描いた HTML を React などで引き継ぐときは、両方で同じ `id` を渡します。`useId()` の値をそのまま使えます: `faceSvg(face, { id: useId() })`

## パーツ

番号は `0` から始まります。`0` は、前髪・めがね・帽子のように付け外しできる物では「なし」です。名前は `partName('glasses', 1)`（日本語は `partName('glasses', 1, 'ja')`）、数は `countOf('glasses')` で調べられます。エディタで作って、その顔（`editor.face`）を写すのが早道です。

| 名前 | パーツ | 番号 | 名前 | パーツ | 番号 |
|---|---|---|---|---|---|
| `front` | 前髪 | 0–35 | `back` | うしろ髪 | 0–35 |
| `hairColor` | 髪の色 | 0–15 | `hat` | かぶり物 | 0–19 |
| `hatColor` | かぶり物の色 | 0–15 | `shape` | 輪郭 | 0–9 |
| `skin` | 肌の色 | 0–9 | `ear` | 耳 | 0–2 |
| `brow` | 眉 | 0–13 | `eye` | 目 | 0–23 |
| `nose` | 鼻 | 0–9 | `mouth` | 口 | 0–19 |
| `cheek` | ほっぺ・そばかす | 0–6 | `mole` | ほくろ | 0–7 |
| `line` | しわ | 0–5 | `glasses` | めがね | 0–13 |
| `glassesColor` | めがねの色 | 0–7 | `beard` | ひげ | 0–12 |
| `earring` | ピアス | 0–5 | `wear` | 服 | 0–21 |
| `wearColor` | 服の色 | 0–15 | `bg` | 背景の色 | 0–15 |

位置や大きさは `browY`・`browTilt`・`eyeY`・`eyeGap`・`eyeSize`・`eyeTilt`・`noseY`・`noseSize`・`mouthY`・`mouthSize` で、`0`〜`6`（`3` が標準）です。

## `<kirigao-face>`

似顔絵を1つ出すタグです。script タグで読み込むか、`import 'kirigao/elements'` と書くと使えます。

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" view="closeup" look blink bounce label="Alice" style="width: 96px; border-radius: 50%"></kirigao-face>
```

| 属性 | 働き |
|---|---|
| `code` | 出す顔 |
| `view` | オプションの `view` と同じ |
| `look` | カーソルの方を見る（触る画面では、ゆっくり見回す） |
| `blink` | ときどきまばたきする |
| `bounce` | 顔や色が替わったら弾む |
| `grain` | 紙の質感の画像の URL |
| `no-background` | 背景を透明にする |
| `label` | 読み上げの名前 |
| `colors` | 好きな色（JSON） |

大きさは CSS の `width` で決めます（既定 `120px`）。縦は `view` の比で決まるので、`height` は書きません。スクリプトを後から読むページでは、大きさを決めて場所を取っておくとずれません: `kirigao-face { width: 96px } kirigao-face:not(:defined) { display: inline-block; vertical-align: middle; aspect-ratio: 1 }`（`bust` は `aspect-ratio: 128 / 142`）

`code`・`face`・`colors` のプロパティで読み書きでき、`look`・`blink`・`bounce` は真偽で切り替えられます。`pop()` でその場で1回弾みます。`::part(face)` は枠、`::part(person)` は中の人です。

`look`・`blink`・`bounce` の動きは、画面に見えている間だけ計算します。OS の「視差効果を減らす」では、どれも止まります。

## `<kirigao-editor>`

パーツを選んで顔を作る画面です。

| 種類 | 名前 |
|---|---|
| 属性 | `code`、`colors`（JSON）、`for`（つなぐ `<kirigao-face>` の id）、`name`・`disabled`（フォーム用）、`lang`（`en` / `ja`。省くと、ページの `lang`、無ければブラウザの言葉）、`theme`（`light` / `dark` / `auto`。既定は `auto` で、端末の明暗に合わせる）、`grain` |
| プロパティ | `code`、`face`、`colors`、`name`、`disabled`、`form`、`canUndo`、`canRedo` |
| メソッド | `random()`、`undo()`、`redo()`、`reset()`、`toSVG(options?)`（属性の質感は付かない）、`await toBlob({ size, type, grain })`（`grain` を省くと属性の質感が付き、`''` で外せる。`type` は `image/png`・`image/jpeg`・`image/webp`（Safari を除く）・`image/svg+xml`） |
| イベント | `change`（決まるたびに1回。`random()` では、顔がぱらぱら替わり終えたとき）、`input`（つまみや色を動かしている途中）。`detail` は `{ code, face, colors }` |
| パーツ | `::part(stage)`、`::part(panel)` |

大きさは、置いた側で決められます。高さを書かないと、幅が 720px 以上のとき `600px`、それより狭いとき `640px` になります（`400px` より低くはなりません）。スクリプトを後から読むページでは、高さを決めておくと、読み込みの前後でずれません: `kirigao-editor { display: block; height: 640px }`

**見た目を合わせる。** 色・角の丸み・書体は、CSS 変数で変えられます。

| CSS 変数 | 変わる所 |
|---|---|
| `--kirigao-bg` | いちばん外の地の色 |
| `--kirigao-panel` | パーツを選ぶ面の色 |
| `--kirigao-tile` | タイルとボタンの面の色 |
| `--kirigao-ink` | 文字とアイコンの色 |
| `--kirigao-accent` | 選んでいる印の色（既定は `--kirigao-ink` と同じ） |
| `--kirigao-radius` | 外側の角の丸み（既定 `28px`）。タイルとボタンの丸みは変わりません |
| `--kirigao-font` | 書体 |

```css
kirigao-editor {
  --kirigao-accent: #d9414e;
  --kirigao-radius: 16px;
}
```

**似顔絵とつなぐ。** `for` でつなぐと、エディタと `<kirigao-face>` は両方向でそろいます。選ぶと似顔絵が替わり、似顔絵の `code`・`colors` を書きかえるとエディタも替わります。似顔絵は、後から足しても置き直しても構いません。

つながったときは、似顔絵に書いてある `code` の顔から始まります。似顔絵に `code` が無いとき・エディタに `code` を書いたとき・もう何か選んだ後なら、エディタの顔を使います。`colors` は、似顔絵に書いてある物から始まります（書いてなければ、色の差し替えなし）。エディタに `colors` を書いたとき・もう何か選んだ後なら、エディタの色を使います。

**フォームで送る。** `name` を付けると、ふつうの入力欄と同じように送られます。符号は `name` に、好きな色を使ったときは `name-colors` に JSON で入ります。

**型。** `import type {} from 'kirigao/react'` で、JSX の `<kirigao-face>` と `<kirigao-editor>` に型が付きます（React 19 以上）。`KirigaoEditor`・`EditorDetail` などの型は `kirigao/elements` にあります。

## 色

色は、組み込みの見本から番号で選ばれます。`colors` に `#rgb` か `#rrggbb` を渡すと、好きな色に差し替えられます。影・眉・口の色もそれに合わせて変わります。

| `colors` のキー | 変わる所 |
|---|---|
| `skin` | 肌 |
| `hair` | 髪 |
| `hat` | かぶり物 |
| `wear` | 服 |
| `glasses` | めがね |
| `background` | 背景 |

差し替えた色は符号に入らないので、符号と一緒に保存してください。

`paletteColors(face, palette)` は、配色に合わせて、その顔の `colors` を返します。`palette` には、組み込みの名前か、自分の配色を渡します。

- 組み込みの配色（`PALETTES`）: `soda`・`sunset`・`neon`・`milk`・`forest`・`riso`・`indigo`・`ink`
- 自分の配色: 下の5つのキーに、色の配列を入れた物

| 配色のキー | 入れる色 |
|---|---|
| `skin` | 肌の色。明るい順 |
| `hair` | 髪の色 |
| `cloth` | 服と帽子の色 |
| `glasses` | めがねの色 |
| `background` | 背景の色 |

## 紙の質感

`grain` に、同梱の `assets/paper-grain.png`（パッケージでは `kirigao/paper-grain.png`）の URL を渡すと、紙の繊維が見えるようになります。

- `<img>` や CSS の背景の中の SVG は、外の画像を読めません。`faceDataUrl` に付けるときは、`await inlineImage(url)` で先に data URL にします。
- 画像に書き出すとき（`toBlob()`・`inlineImage()`）は、質感の画像を、ページと同じサイトに置きます。ほかのサイトの画像は、そのサイトが許していない限り、ブラウザが中身を読ませません。そのとき `toBlob()` は、属性の質感を付けずに書き出して、コンソールで知らせます。`toBlob({ grain })` に渡した画像と `inlineImage()` は、例外になります。
- `grain` は、ふつうの画像と同じように読み込みます。利用者が入力した URL を、そのまま渡さないでください。

## 顔の符号

符号は `f2` ＋ 32文字で、1文字がパーツ1つを表します。URL・ファイル名・データベースにそのまま入ります。保存する欄の長さには余裕を持たせてください。後の版で足したパーツを使うと、パーツ1つにつき2文字までの長い符号（`f3`）になることがあります。知らない符号を `fromCode` に渡すと `null` が返ります。

新しいパーツは一覧の後ろに足すだけなので、**保存した符号のパーツは、あとの版でも変わりません**。

## 正しくない値を渡したとき

| 渡した物 | どうなるか |
|---|---|
| 外から来た符号 | `fromCode` は、読めない物には何でも `null` を返し、例外を出しません。保存データはこれで確かめます |
| ほかの関数に渡した符号・オプション | 読めない符号と、正しくない値（`size`・`view`・`id`・色・配色の名前など）は、`TypeError` になります。空の色と、知らない名前の色は、無視します |
| 範囲の外の番号 | いちばん近い番号を使い、コンソールで知らせます。`partName` は、空の文字を返します |
| 部品の属性・プロパティ | 例外になりません。読めない符号は、`<kirigao-face>` では標準の顔になり、`<kirigao-editor>` では無視します。正しくない `view` は `portrait` に、JSON として読めない `colors` は色の指定なしになります。どれもコンソールで知らせます |

## エディタを自作する

エディタを自作するときは、`kirigao/kit` の道具を使います。説明は [ARCHITECTURE.md](ARCHITECTURE.md) にあります。
