[![kirigao で作った切り紙の似顔絵](demo/assets/hero.jpg)](https://maxitter.github.io/kirigao/)

# kirigao

**切り紙ふうの似顔絵を、SVG だけで描くライブラリ。** 髪・目・めがね・服など、238種類の手描きのパーツを、紙のように重ねて顔にします。組み込み済みのエディタを置けば、使う人が自分で似顔絵を作れます。どの顔も34文字の符号で保存でき、依存パッケージはありません。

[デモ](https://maxitter.github.io/kirigao/) · [使い方ガイド](docs/GUIDE.ja.md) · [API 早見表](docs/API.ja.md) · [English](README.md)

![紙を重ねて、似顔絵をつくれる。髪・顔・めがね・服の紙が、1枚ずつ浮いて重なっている](docs/images/layers.ja.jpg)

髪も、めがねも、服も、ぜんぶ紙で。重ねるだけで、あっという間に完成。

![豊富なパーツで、どんな顔でも。パーツの見本の列と、できあがった似顔絵](docs/images/parts.ja.jpg)

パーツの数は238種類。組み合わせのパターンは約5.9京種類。あなたそっくりの顔が絶対につくれる。

![SVGだから、配色も自由。配色の見本と、同じ配色に着がえた大勢の似顔絵](docs/images/colors.ja.jpg)

サイトやアプリの世界観に合わせて、どんな色にも変更できます。

[![顔をつくるエディタ。左に似顔絵、右にパーツを選ぶタイル](docs/images/editor.ja.jpg)](https://maxitter.github.io/kirigao/demo/editor.html)

エディタも入っています。置くだけで、使う人が自分の顔を作れます。

## 30秒で使う

script タグ1本で動きます。ビルドは要りません。

```html
<!doctype html>
<script src="https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/dist/kirigao.global.js"></script>

<kirigao-face id="me" code="f29b60a070633m33336331331001100k4c" look blink bounce></kirigao-face>
<kirigao-editor for="me"></kirigao-editor>
```

`<kirigao-face>` は、カーソルの方を見て、まばたきします。`<kirigao-editor>` で選ぶと、`for` でつないだ似顔絵がその場で替わります。

バンドラーや Node.js では、GitHub から入れます（npm には未公開です）。

```sh
npm install github:maxitter/kirigao
```

```js
import { faceSvg, randomFace } from 'kirigao';

const svg = faceSvg(randomFace(), { size: 240 });
```

## 使い方

やりたいことから選べます。どれも、写せばそのまま動くコードつきです。

| やりたいこと | 使う物 |
|---|---|
| [顔を1つ出す](docs/GUIDE.ja.md#1-顔を1つ出す) | `<kirigao-face>` |
| [動きを付ける](docs/GUIDE.ja.md#2-動きを付ける) | `look`・`blink`・`bounce` |
| [使う人に顔を作ってもらう](docs/GUIDE.ja.md#3-使う人に顔を作ってもらう) | `<kirigao-editor>` |
| [作った顔を保存する](docs/GUIDE.ja.md#4-作った顔を保存する) | `change` イベント・符号 |
| [画像として書き出す](docs/GUIDE.ja.md#5-画像として書き出す) | `toBlob()`・`faceDataUrl()` |
| [おおぜい並べる](docs/GUIDE.ja.md#6-おおぜい並べる) | `randomFaces()` |
| [色を変える](docs/GUIDE.ja.md#7-色を変える) | `colors`・`paletteColors()` |
| [紙の質感を付ける](docs/GUIDE.ja.md#8-紙の質感を付ける) | `grain` |
| [サーバーや Node.js で描く](docs/GUIDE.ja.md#9-サーバーや-nodejs-で描く) | `faceSvg()` |
| [React や Vue で使う](docs/GUIDE.ja.md#10-react-や-vue-で使う) | `kirigao/react` |
| [顔をコードで決める](docs/GUIDE.ja.md#11-顔をコードで決める) | `presetFace()`・`partName()` |

動く見本（自分のページに写すときは、script の `src` を上の URL に替えます）:

- [wall.html](examples/wall.html): カーソルを追い、1人ずつ替わっていく大勢の顔
- [form.html](examples/form.html): フォームの中のエディタと、その場で替わる似顔絵
- [layers.html](examples/layers.html): 紙の重なりを立体で見る
- [editor.html](examples/editor.html)、[face.html](examples/face.html)、[node.mjs](examples/node.mjs): 基本の形

## 文書

| 文書 | 書いてあること |
|---|---|
| [使い方ガイド](docs/GUIDE.ja.md) | やりたいことごとの手順とコード例 |
| [API 早見表](docs/API.ja.md) | 関数・オプション・属性・パーツの一覧 |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | 中の作りと、エディタを自作するための道具（英語） |
| [CHANGELOG.md](CHANGELOG.md) | 変更の履歴（英語） |

## 大きさと対応環境

- `kirigao`（絵を描く部分だけ）: gzip で約 103 KB。`kirigao.global.js`（エディタもふくむ全部入り）: gzip で約 112 KB。
- ES2022。いまの Chrome・Edge・Firefox・Safari と、Node.js 18 以上。画面の部品はブラウザ用、絵を描く関数はどちらでも動きます。

## 開発に参加する

髪型やめがねを足したいときは、[CONTRIBUTING.md](CONTRIBUTING.md) に1つ足す手順の通し例があります。絵の決まりは [docs/DESIGN.md](docs/DESIGN.md) です。

## ライセンス

商用でなければ、自由に使えます（[PolyForm Noncommercial License 1.0.0](LICENSE)）。趣味の制作・学習・学校や非営利の団体などで、使うことも、改変することも、配ることもできます。配るときは、改変した物でも、ライセンス（またはそのリンク）と `Required Notice` の行（原作者が [@purototaipucom](https://x.com/purototaipucom) であることと、この配布元の URL）を必ず一緒に付けてください。

**作った顔の画像は、仕事でも自由に使えます。** アイコン・名刺・SNS・動画・会社の資料・広告など、表示も連絡も要りません。ただし、画像そのものを売ること（スタンプ・グッズ・素材集・NFT など）は別です。

**画像を売りたいときと、kirigao そのものを商用で使いたいとき**（エディタや絵を描く関数を、製品や会社のサービスに組み込むなど）**は、先にご相談ください。** [issue](https://github.com/maxitter/kirigao/issues) に、やりたいことを書いてください（issue は公開されるので、秘密の内容は書かないでください）。

ここに書いたのは要約です。正式な条件は [LICENSE](LICENSE)（英語）です。
