# 使い方ガイド

やりたいことごとに、写せばそのまま動くコードを並べました。上から順に読むと、ひととおり使えるようになります。

[English](GUIDE.md) · [API 早見表](API.ja.md) · [README](../README.ja.md)

- [はじめに](#はじめに)
- [1. 顔を1つ出す](#1-顔を1つ出す)
- [2. 動きを付ける](#2-動きを付ける)
- [3. 使う人に顔を作ってもらう](#3-使う人に顔を作ってもらう)
- [4. 作った顔を保存する](#4-作った顔を保存する)
- [5. 画像として書き出す](#5-画像として書き出す)
- [6. おおぜい並べる](#6-おおぜい並べる)
- [7. 色を変える](#7-色を変える)
- [8. 紙の質感を付ける](#8-紙の質感を付ける)
- [9. サーバーや Node.js で描く](#9-サーバーや-nodejs-で描く)
- [10. React や Vue で使う](#10-react-や-vue-で使う)
- [11. 顔をコードで決める](#11-顔をコードで決める)
- [こまったとき](#こまったとき)

## はじめに

入れ方は2つあります。

**script タグで読み込む。** ビルドは要りません。HTML に1行足すだけです。

```html
<script src="https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/dist/kirigao.global.js"></script>
```

これで、`<kirigao-face>` と `<kirigao-editor>` の2つのタグが使えるようになります。関数は、`kirigao.randomFace()` のように `kirigao` から呼びます。

**パッケージとして入れる。** バンドラー（Vite など）や Node.js で使うときです。GitHub から入れます（npm には未公開です）。

```sh
npm install github:maxitter/kirigao
```

```js
import { faceSvg, randomFace } from 'kirigao'; // 絵を描く関数
import 'kirigao/elements'; // <kirigao-face> と <kirigao-editor>
```

このガイドの HTML の例は、上の script タグを読み込んだページに、そのまま貼れます。どれも単独で動きます。同じページで組み合わせるときは、`<kirigao-face>` と `<kirigao-editor>` を重ねて置かないようにします（例ごとに1つずつ入っています）。

`import` で始まる例は、パッケージとして入れたときの書き方です。script タグのページで使うときは、`import` の行を消して、関数の前に `kirigao.` を付けます（`faceSvg(…)` → `kirigao.faceSvg(…)`）。画像を import する例と React の例は、パッケージのときだけ使えます。

## 1. 顔を1つ出す

`<kirigao-face>` に、顔の符号を渡します。

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c"></kirigao-face>
```

**符号**は、顔1つを表す34文字です。[デモのエディタ](https://maxitter.github.io/kirigao/demo/editor.html)で顔を作ると、上に符号が出ます。横のボタンでコピーできます（好きな色に変えた分は、符号に入りません）。

大きさは、CSS の `width` で決めます（既定は `120px`）。縦は自動で決まるので、`height` は書きません。丸いアイコンにするなら、`border-radius` を付けます。

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" view="closeup" label="Alice" style="width: 96px; border-radius: 50%"></kirigao-face>
```

`view` で、顔のどこまでを見せるかを選べます。

![view の3種類: portrait・closeup・bust](images/views.jpg)

| `view` | 見え方 |
|---|---|
| `portrait` | 証明写真のような正方形（既定） |
| `closeup` | 顔を大きく。小さいアイコン向き |
| `bust` | 胸まで。縦長 |

`label` は、読み上げソフトが読む名前です。省くと、飾りの絵として扱います。

## 2. 動きを付ける

属性を書くだけで、動きます。

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" look blink bounce></kirigao-face>
```

| 属性 | 動き |
|---|---|
| `look` | カーソルの方を見る（触る画面では、ゆっくり見回す） |
| `blink` | ときどきまばたきする |
| `bounce` | 顔や色が替わったら弾む |

顔は、JavaScript から `face`（または `code`）に入れると替わります。

```html
<kirigao-face id="hello" code="f29b60a070633m33336331331001100k4c" bounce></kirigao-face>

<script>
  const hello = document.getElementById('hello');
  // 押すたびに、別の人になる
  hello.addEventListener('click', () => {
    hello.face = kirigao.randomFace();
  });
</script>
```

動きは、画面に見えている間だけ計算します。OS の「視差効果を減らす」を入れている人には、どれも止まった絵で出ます。

## 3. 使う人に顔を作ってもらう

`<kirigao-editor>` を置くと、パーツを選んで顔を作る画面になります。`for` に `<kirigao-face>` の `id` を書くと、選ぶたびに、その似顔絵が替わります。

```html
<kirigao-face id="me" code="f29b60a070633m33336331331001100k4c" look blink bounce></kirigao-face>
<kirigao-editor for="me" lang="ja"></kirigao-editor>
```

![顔をつくるエディタ](images/editor.ja.jpg)

絵は、[デモのページ](https://maxitter.github.io/kirigao/demo/editor.html)です。上に並ぶ符号と PNG・SVG のボタンは、このページが足した物です（[4](#4-作った顔を保存する) と [5](#5-画像として書き出す) の書き方で作れます）。

| 属性 | 働き |
|---|---|
| `lang` | 表示の言葉。`en` か `ja`（省くと、ページの `lang`、無ければブラウザの言葉） |
| `theme` | `light`・`dark`・`auto`（既定。端末の明暗に合わせる） |
| `code` | はじめに出す顔 |

大きさは、ふつうの要素と同じように CSS で決めます。狭い幅では、似顔絵が上・パーツが下の並びに変わります。

```css
kirigao-editor { width: 100%; height: 640px; }
```

高さを書かないと、幅が 720px 以上のとき `600px`、それより狭いとき `640px` になります。

色や角の丸みは、CSS 変数で合わせられます（[API 早見表](API.ja.md#kirigao-editor)）。

## 4. 作った顔を保存する

エディタは、顔が決まるたびに `change` イベントを出します。`detail` に、符号（`code`）と、好きな色を使ったときの色（`colors`）が入っています。この2つを保存しておけば、同じ顔をいつでも出せます。

```html
<kirigao-editor lang="ja"></kirigao-editor>
<script>
  const editor = document.querySelector('kirigao-editor');
  editor.addEventListener('change', (e) => {
    localStorage.setItem('avatar', JSON.stringify(e.detail)); // { code, face, colors }
  });

  // 次に開いたとき、続きから
  try {
    const saved = JSON.parse(localStorage.getItem('avatar'));
    if (saved) {
      editor.code = saved.code;
      editor.colors = saved.colors;
    }
  } catch {
    // 保存データが壊れていたら、はじめの顔から始める
  }
</script>
```

保存した顔は、ほかのページの `<kirigao-face>` にも、同じ2つを入れて出します（`localStorage` は、プロトコル・ホスト・ポートが同じページどうしで共有されます）。

```html
<kirigao-face id="avatar"></kirigao-face>
<script>
  const avatar = document.getElementById('avatar');
  try {
    const saved = JSON.parse(localStorage.getItem('avatar'));
    if (saved) {
      avatar.code = saved.code;
      avatar.colors = saved.colors;
    }
  } catch {
    // 保存データが壊れていたら、標準の顔のまま
  }
</script>
```

**フォームで送る。** `name` を付けると、ふつうの入力欄と同じように送られます。符号は `name` に、好きな色を使ったときは `name-colors` に JSON で入ります。

```html
<form method="post">
  <kirigao-editor name="avatar"></kirigao-editor>
  <button>保存</button>
</form>
```

受け取るのは、あなたのサーバーです。送られる中身をその場で見られる見本が、[examples/form.html](../examples/form.html) にあります。

**サーバーで受け取る。** 外から来た符号は、`fromCode` で確かめてから使います。読めない物には何でも `null` を返し、例外を出しません。

```js
import { fromCode } from 'kirigao';

const face = fromCode('f29b60a070633m33336331331001100k4c'); // 読めない符号なら null
```

符号は、URL・ファイル名・データベースにそのまま入ります。保存する欄の長さには、余裕を持たせてください（[顔の符号](API.ja.md#顔の符号)）。

## 5. 画像として書き出す

エディタの `toBlob()` で、いまの顔を PNG にできます。

```html
<kirigao-editor></kirigao-editor>
<button id="save" type="button">PNG で保存</button>

<script>
  document.getElementById('save').addEventListener('click', async () => {
    const editor = document.querySelector('kirigao-editor');
    const code = editor.code; // 待っている間に顔が替わっても、名前がずれない
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await editor.toBlob({ size: 1024 }));
    link.download = `${code}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
</script>
```

`type` に `image/jpeg`・`image/webp`（Safari を除く）・`image/svg+xml` も渡せます。SVG の文字列がほしいときは `editor.toSVG()` です。`toSVG()` は、エディタの `grain` 属性の質感を引き継ぎません。質感の付いた SVG は、`grain` 属性を付けたエディタの `toBlob({ type: 'image/svg+xml' })` で作ります。

エディタを使わないときは、符号から直接作れます。

```js
import { faceDataUrl, faceSvg } from 'kirigao';

const code = 'f29b60a070633m33336331331001100k4c';
const svg = faceSvg(code, { size: 512 }); // SVG の文字列
const url = faceDataUrl(code, { size: 512 }); // <img src> や CSS の url() に入れられる
```

## 6. おおぜい並べる

`randomFaces(人数)` は、並べても同じ人や似た人がいるように見えない顔を、まとめて返します。

```html
<div id="wall" style="display: grid; grid-template-columns: repeat(6, 1fr)"></div>
<script>
  const faces = kirigao.randomFaces(24).map((face) => {
    const el = document.createElement('kirigao-face');
    for (const name of ['look', 'blink', 'bounce']) el.setAttribute(name, '');
    el.style.width = '100%';
    el.face = face;
    return el;
  });
  document.getElementById('wall').append(...faces);

  // 1秒ごとに、だれかが別の人に替わる
  setInterval(() => {
    const [next] = kirigao.randomFaces(1, { avoid: faces.map((el) => el.face) });
    faces[Math.floor(Math.random() * faces.length)].face = next;
  }, 1000);
</script>
```

後から足すときは、もう並んでいる顔を `avoid` に渡します。デモの1枚目は、この書き方です。

## 7. 色を変える

色は、組み込みの見本から番号で選ばれます。`#rgb` か `#rrggbb` で、好きな色に差し替えられます。影・眉・口の色も、それに合わせて変わります。

```js
import { faceSvg, randomFace } from 'kirigao';

faceSvg(randomFace(), { colors: { skin: '#9fc3ff', hair: '#1c2a8c', background: '#ffffff' } });
```

タグでは、`colors` に JSON で書きます。

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" colors='{"skin":"#9fc3ff","hair":"#1c2a8c","background":"#ffffff"}'></kirigao-face>
```

`colors` のキーは `skin`・`hair`・`hat`・`wear`・`glasses`・`background` です。**差し替えた色は符号に入らないので、符号と一緒に保存してください。**

### 配色をそろえる

`paletteColors` は、配色を1つ選ぶだけで、顔ごとに合う色を決めます。何人並べても、まとまって見えます。

```js
import { faceSvg, paletteColors, randomFace } from 'kirigao';

const face = randomFace();
faceSvg(face, { colors: paletteColors(face, 'soda') });
```

配色は8種類です。

![8つの配色: soda・sunset・neon・milk・forest・riso・indigo・ink](images/palettes.jpg)

タグで並べるときは、顔ごとに `colors` に入れます。

```html
<div id="team" style="display: grid; grid-template-columns: repeat(6, 1fr)"></div>
<script>
  const team = kirigao.randomFaces(12).map((face) => {
    const el = document.createElement('kirigao-face');
    el.style.width = '100%';
    el.face = face;
    el.colors = kirigao.paletteColors(face, 'forest'); // 顔を替えたら、色も決め直す
    return el;
  });
  document.getElementById('team').append(...team);
</script>
```

自分の配色も渡せます。

```js
import { faceSvg, paletteColors, randomFace } from 'kirigao';

const brand = {
  skin: ['#FFE3D0', '#EFB592', '#A2624A'], // 明るい順
  hair: ['#17404D', '#D9414E'],
  cloth: ['#FFF7E6', '#D9414E', '#F7C95C'], // 服と帽子
  glasses: ['#17404D'],
  background: ['#5FC2BA', '#A9DDE0'],
};
const face = randomFace();
faceSvg(face, { colors: paletteColors(face, brand) });
```

## 8. 紙の質感を付ける

同梱の `assets/paper-grain.png` を `grain` に渡すと、紙の繊維が見えるようになります。画面ぜんたいにではなく、髪・顔・服の紙1枚ごとに貼ります。

![紙の質感なし（左）と、あり（右）](images/grain.jpg)

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" grain="https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/assets/paper-grain.png"></kirigao-face>
```

バンドラーでは、画像を import すると、その URL が手に入ります。

```js
import 'kirigao/elements';
import grain from 'kirigao/paper-grain.png'; // Vite など

const face = document.createElement('kirigao-face');
face.setAttribute('grain', grain);
document.body.append(face);
```

**画像に書き出すときは、質感の画像を自分のサイトに置きます。** [assets/paper-grain.png](../assets/paper-grain.png) を、自分のサイトに写してください（下の例では、サイトの直下に置いています）。ほかのサイトの画像は、そのサイトが許していない限り、ブラウザが中身を読ませません。そのとき `toBlob()` は、質感なしで書き出します。

`<img>` や CSS の背景の中の SVG は、外の画像を読めません。`faceDataUrl` に付けるときは、`inlineImage` で先に data URL にします（`await` を使うので、script に `type="module"` を付けます）。

```html
<img id="card" alt="">
<script type="module">
  const grain = await kirigao.inlineImage('/paper-grain.png'); // 自分のサイトに置いた画像
  document.getElementById('card').src = kirigao.faceDataUrl(kirigao.randomFace(), { grain });
</script>
```

`grain` は、ふつうの画像と同じように読み込みます。利用者が入力した URL を、そのまま渡さないでください。

## 9. サーバーや Node.js で描く

絵を描く関数は、ブラウザが無くても動きます。返ってくるのは SVG の文字列なので、HTML に埋めても、ファイルに書いても、そのまま返しても使えます。

```js
import { faceSvg, randomFace, toCode } from 'kirigao';

const face = randomFace();
const svg = faceSvg(face, { size: 512 }); // '<svg …>…</svg>'
const code = toCode(face); // 保存するのは、この34文字
```

Node.js では、ファイルの名前を `.mjs` にするか、`package.json` に `"type": "module"` を足します。ファイルに書き出す例は [examples/node.mjs](../examples/node.mjs) にあります。

サーバーで描いた HTML を React などで引き継ぐときは、両方で同じ `id` を渡します。`useId()` の値をそのまま使えます: `faceSvg(face, { id: useId() })`

## 10. React や Vue で使う

`import type {} from 'kirigao/react'` で、JSX の `<kirigao-face>` と `<kirigao-editor>` に型が付きます（React 19 以上）。

```tsx
import { useEffect, useRef } from 'react';
import type { EditorDetail, KirigaoEditor } from 'kirigao/elements';
import type {} from 'kirigao/react';
import 'kirigao/elements';

export function AvatarEditor({ code, onSave }: { code: string; onSave: (d: EditorDetail) => void }) {
  const ref = useRef<KirigaoEditor>(null);
  useEffect(() => {
    const editor = ref.current;
    const save = (e: CustomEvent<EditorDetail>) => onSave(e.detail);
    editor?.addEventListener('change', save);
    return () => editor?.removeEventListener('change', save);
  }, [onSave]);
  return (
    <>
      <kirigao-face id="me" code={code} look blink bounce />
      <kirigao-editor ref={ref} for="me" />
    </>
  );
}
```

サーバー側で描くときは、`colors` を JSON の文字列で渡します（オブジェクトは HTML に残りません）: `<kirigao-face code={code} colors={JSON.stringify(colors)} />`

Vue では、`compilerOptions.isCustomElement` に `(tag) => tag.startsWith('kirigao-')` を渡します。Svelte はそのまま使えます。

## 11. 顔をコードで決める

顔は、符号のほかに、パーツの番号でも渡せます。言わなかったパーツは標準になります。

```js
import { countOf, describeFace, faceSvg, partName, presetFace } from 'kirigao';

faceSvg({ front: 5, back: 7, glasses: 1 }); // 前髪5番・うしろ髪7番・めがね1番
faceSvg(presetFace(3)); // 見本の顔24人（0〜23）

countOf('glasses'); // 14。めがねの種類の数
partName('glasses', 1); // 'Round'
partName('glasses', 1, 'ja'); // 'まる'
describeFace({ front: 5, back: 7, glasses: 1 }, 'ja'); // '髪は黒のまるい前髪とロング、…'
```

`describeFace` は、顔のようすを言葉にします。画像の代わりの文（`label` や `alt`）に使えます。`'ja'` を省くと英語になります。

パーツの名前と番号の一覧は、[API 早見表](API.ja.md#パーツ)にあります。エディタで作って、その顔（`editor.face`）を写すのが早道です。

## こまったとき

**読み込みが終わるまで、まわりの物の位置がずれる。** スクリプトを後から読むページでは、大きさを CSS で決めておきます。読み込みの前後で、同じ大きさになります。

```css
kirigao-face { width: 96px; }
kirigao-face:not(:defined) { display: inline-block; vertical-align: middle; aspect-ratio: 1; }
kirigao-editor { display: block; height: 640px; }
```

`view="bust"` の顔は縦長なので、`aspect-ratio: 128 / 142` にします。

**次に開いたら、変えた色が元に戻っている。** 好きな色（`colors`）は符号に入りません。[符号と一緒に保存します](#4-作った顔を保存する)。

**`<img>` にすると、紙の質感が出ない。** `<img>` の中の SVG は、外の画像を読めません。[先に data URL にします](#8-紙の質感を付ける)。

**書き出した画像に、紙の質感が付かない。** 質感の画像が、ほかのサイトにあります。[自分のサイトに置きます](#8-紙の質感を付ける)。`toSVG()` は、`grain` 属性の質感を引き継ぎません（[5. 画像として書き出す](#5-画像として書き出す)）。

**動かない。** OS の「視差効果を減らす」が入っていると、`look`・`blink`・`bounce` は止まります。

**版を上げたら、保存した顔が変わらないか心配。** 変わりません。新しいパーツは一覧の後ろに足すだけなので、保存した符号のパーツは、あとの版でも同じです。

**読めない符号を渡したら、どうなるか。** `fromCode` は `null` を返します。ほかの場合は [API 早見表](API.ja.md#正しくない値を渡したとき)にまとめました。
