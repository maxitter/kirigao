# Guide

Code for each thing you want to do, ready to copy and run as it is. Read it from top to bottom, and you will know the basics.

[日本語](GUIDE.ja.md) · [API reference](API.md) · [README](../README.md)

- [Getting started](#getting-started)
- [1. Show a face](#1-show-a-face)
- [2. Add motion](#2-add-motion)
- [3. Let people make their own](#3-let-people-make-their-own)
- [4. Save the face](#4-save-the-face)
- [5. Export an image](#5-export-an-image)
- [6. Show a crowd](#6-show-a-crowd)
- [7. Change the colors](#7-change-the-colors)
- [8. Add paper texture](#8-add-paper-texture)
- [9. Draw on a server or in Node.js](#9-draw-on-a-server-or-in-nodejs)
- [10. Use it with React or Vue](#10-use-it-with-react-or-vue)
- [11. Build a face in code](#11-build-a-face-in-code)
- [Troubleshooting](#troubleshooting)

## Getting started

There are two ways to install it.

**Load it with a script tag.** No build step. Just add one line to your HTML.

```html
<script src="https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/dist/kirigao.global.js"></script>
```

Now you can use two tags, `<kirigao-face>` and `<kirigao-editor>`. Call the functions from `kirigao`, as in `kirigao.randomFace()`.

**Install it as a package.** This is for a bundler, such as Vite, or Node.js. Install it from GitHub (it is not on npm yet).

```sh
npm install github:maxitter/kirigao
```

```js
import { faceSvg, randomFace } from 'kirigao'; // the drawing functions
import 'kirigao/elements'; // <kirigao-face> and <kirigao-editor>
```

You can paste the HTML examples in this guide as they are into a page that loads the script tag above. Each one works on its own. When you combine them on one page, take care not to place `<kirigao-face>` or `<kirigao-editor>` twice (each example brings its own).

Examples that start with `import` are written for the package. To use one in a page with the script tag, drop the `import` lines and put `kirigao.` in front of the functions (`faceSvg(…)` becomes `kirigao.faceSvg(…)`). The examples that import an image, and the React example, only work with the package.

## 1. Show a face

Give `<kirigao-face>` a face code.

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c"></kirigao-face>
```

A **face code** is 34 characters that stand for one face. Make a face in the [demo editor](https://maxitter.github.io/kirigao/demo/editor.html), and its code appears at the top. The button next to it copies it (colors you changed to your own are not part of the code).

Set the size with CSS `width` (default `120px`). The height follows on its own, so do not set `height`. For a round icon, add `border-radius`.

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" view="closeup" label="Alice" style="width: 96px; border-radius: 50%"></kirigao-face>
```

Choose how much of the person to show with `view`.

![The three views: portrait, closeup and bust](images/views.jpg)

| `view` | What you see |
|---|---|
| `portrait` | a square, like an ID photo (default) |
| `closeup` | a larger face, for small icons |
| `bust` | down to the chest, taller than it is wide |

`label` is the name that screen readers read out. Without it the image is decorative.

## 2. Add motion

Add the attributes, and the face moves.

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" look blink bounce></kirigao-face>
```

| Attribute | What it does |
|---|---|
| `look` | follow the pointer; look around slowly on touch screens |
| `blink` | blink now and then |
| `bounce` | bounce when the face or its colors change |

To change the face from JavaScript, set `face` (or `code`).

```html
<kirigao-face id="hello" code="f29b60a070633m33336331331001100k4c" bounce></kirigao-face>

<script>
  const hello = document.getElementById('hello');
  // Every click turns them into someone else
  hello.addEventListener('click', () => {
    hello.face = kirigao.randomFace();
  });
</script>
```

Only faces on screen are animated. People who ask their system for reduced motion see a still picture.

## 3. Let people make their own

Place `<kirigao-editor>` to get a screen for picking parts and making a face. Set `for` to the `id` of a `<kirigao-face>`, and that face changes with every pick.

```html
<kirigao-face id="me" code="f29b60a070633m33336331331001100k4c" look blink bounce></kirigao-face>
<kirigao-editor for="me" lang="en"></kirigao-editor>
```

![The face editor](images/editor.en.jpg)

The picture is the [demo page](https://maxitter.github.io/kirigao/demo/editor.html). The code and the PNG and SVG buttons along the top are added by that page (sections [4](#4-save-the-face) and [5](#5-export-an-image) show how).

| Attribute | What it does |
|---|---|
| `lang` | the language of the editor, `en` or `ja` (if left out: the `lang` of the page, then the language of the browser) |
| `theme` | `light`, `dark` or `auto` (the default, which follows the system) |
| `code` | the face to start with |

Set the size with CSS, like any other element. When the editor is narrow, the portrait goes on top and the parts below.

```css
kirigao-editor { width: 100%; height: 640px; }
```

Without a height, the editor is `600px` tall when it is 720px wide or more, and `640px` when it is narrower.

Match the colors and the rounding of the corners with CSS variables ([API reference](API.md#kirigao-editor)).

## 4. Save the face

The editor sends a `change` event once per choice. `detail` holds the face code (`code`) and the custom colors, if any (`colors`). Save these two, and you can show the same face at any time.

```html
<kirigao-editor lang="en"></kirigao-editor>
<script>
  const editor = document.querySelector('kirigao-editor');
  editor.addEventListener('change', (e) => {
    localStorage.setItem('avatar', JSON.stringify(e.detail)); // { code, face, colors }
  });

  // Pick up where you left off
  try {
    const saved = JSON.parse(localStorage.getItem('avatar'));
    if (saved) {
      editor.code = saved.code;
      editor.colors = saved.colors;
    }
  } catch {
    // The saved data is broken: start from the default face
  }
</script>
```

To show the saved face on another page, give a `<kirigao-face>` the same two values (`localStorage` is shared between pages with the same scheme, host and port).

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
    // if the stored value is broken, keep the default face
  }
</script>
```

**In a form.** With a `name`, the editor is submitted like any other field. The code goes to `name`, and custom colors, if any, to `name-colors` as JSON.

```html
<form method="post">
  <kirigao-editor name="avatar"></kirigao-editor>
  <button>Save</button>
</form>
```

Your server receives it. [examples/form.html](../examples/form.html) shows what is sent, without a server.

**On a server.** Check a code from outside with `fromCode` before you use it. It returns `null` for anything it cannot read, and never throws.

```js
import { fromCode } from 'kirigao';

const face = fromCode('f29b60a070633m33336331331001100k4c'); // null if the code is not valid
```

A code is safe in URLs, file names and databases. Leave room for longer codes when you store them ([Face codes](API.md#face-codes)).

## 5. Export an image

`toBlob()` on the editor turns the current face into a PNG.

```html
<kirigao-editor></kirigao-editor>
<button id="save" type="button">Save as PNG</button>

<script>
  document.getElementById('save').addEventListener('click', async () => {
    const editor = document.querySelector('kirigao-editor');
    const code = editor.code; // the name stays right even if the face changes while we wait
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await editor.toBlob({ size: 1024 }));
    link.download = `${code}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
</script>
```

`type` also takes `image/jpeg`, `image/webp` (not in Safari) and `image/svg+xml`. For an SVG string, use `editor.toSVG()`. It does not pick up the texture of the editor's `grain` attribute: for an SVG with the texture, call `toBlob({ type: 'image/svg+xml' })` on an editor that has the `grain` attribute.

Without the editor, you can make an image straight from a code.

```js
import { faceDataUrl, faceSvg } from 'kirigao';

const code = 'f29b60a070633m33336331331001100k4c';
const svg = faceSvg(code, { size: 512 }); // SVG string
const url = faceDataUrl(code, { size: 512 }); // for <img src> or CSS url()
```

## 6. Show a crowd

`randomFaces(count)` returns an array of faces that do not look like each other side by side.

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

  // Every second, someone turns into someone else
  setInterval(() => {
    const [next] = kirigao.randomFaces(1, { avoid: faces.map((el) => el.face) });
    faces[Math.floor(Math.random() * faces.length)].face = next;
  }, 1000);
</script>
```

To add more later, pass the ones already on screen as `avoid`. This is what the first screen of the demo does.

## 7. Change the colors

Each face picks its colors from built-in palettes. Override any of them with `#rgb` or `#rrggbb`; shadows, brows and lips follow.

```js
import { faceSvg, randomFace } from 'kirigao';

faceSvg(randomFace(), { colors: { skin: '#9fc3ff', hair: '#1c2a8c', background: '#ffffff' } });
```

On the tag, write `colors` as JSON.

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" colors='{"skin":"#9fc3ff","hair":"#1c2a8c","background":"#ffffff"}'></kirigao-face>
```

The keys of `colors` are `skin`, `hair`, `hat`, `wear`, `glasses` and `background`. **Custom colors are not part of the face code, so store them next to it.**

### Matching palettes

`paletteColors` picks matching colors for each face from one palette, so a whole crowd looks like a set.

```js
import { faceSvg, paletteColors, randomFace } from 'kirigao';

const face = randomFace();
faceSvg(face, { colors: paletteColors(face, 'soda') });
```

Eight palettes are included.

![The eight palettes: soda, sunset, neon, milk, forest, riso, indigo and ink](images/palettes.jpg)

With tags, set `colors` on each face.

```html
<div id="team" style="display: grid; grid-template-columns: repeat(6, 1fr)"></div>
<script>
  const team = kirigao.randomFaces(12).map((face) => {
    const el = document.createElement('kirigao-face');
    el.style.width = '100%';
    el.face = face;
    el.colors = kirigao.paletteColors(face, 'forest'); // when the face changes, work out the colors again
    return el;
  });
  document.getElementById('team').append(...team);
</script>
```

You can also pass your own.

```js
import { faceSvg, paletteColors, randomFace } from 'kirigao';

const brand = {
  skin: ['#FFE3D0', '#EFB592', '#A2624A'], // light to dark
  hair: ['#17404D', '#D9414E'],
  cloth: ['#FFF7E6', '#D9414E', '#F7C95C'], // clothes and hats
  glasses: ['#17404D'],
  background: ['#5FC2BA', '#A9DDE0'],
};
const face = randomFace();
faceSvg(face, { colors: paletteColors(face, brand) });
```

## 8. Add paper texture

Pass the bundled `assets/paper-grain.png` as `grain` to show the fibers of the paper. It is glued to each sheet of paper (hair, face, clothes), not to the screen.

![Without paper texture (left) and with it (right)](images/grain.jpg)

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" grain="https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/assets/paper-grain.png"></kirigao-face>
```

With a bundler, importing the image gives you its URL.

```js
import 'kirigao/elements';
import grain from 'kirigao/paper-grain.png'; // Vite and others

const face = document.createElement('kirigao-face');
face.setAttribute('grain', grain);
document.body.append(face);
```

**To export images, keep the texture on your own site.** Copy [assets/paper-grain.png](../assets/paper-grain.png) to your own site (the example below keeps it at the top of the site). A browser does not let a page read an image from another site unless that site allows it, and `toBlob()` then exports without the texture.

An SVG inside `<img>` or a CSS background cannot load other images. For `faceDataUrl`, turn the texture into a data URL first with `inlineImage` (it needs `await`, so the script has `type="module"`).

```html
<img id="card" alt="">
<script type="module">
  const grain = await kirigao.inlineImage('/paper-grain.png'); // the image on your own site
  document.getElementById('card').src = kirigao.faceDataUrl(kirigao.randomFace(), { grain });
</script>
```

`grain` is loaded like any image, so do not pass on a URL that a visitor typed in.

## 9. Draw on a server or in Node.js

The drawing functions work without a browser. They return an SVG string, so you can put it in HTML, write it to a file or send it as it is.

```js
import { faceSvg, randomFace, toCode } from 'kirigao';

const face = randomFace();
const svg = faceSvg(face, { size: 512 }); // '<svg …>…</svg>'
const code = toCode(face); // these 34 characters are what you save
```

In Node.js, name the file `.mjs` or add `"type": "module"` to `package.json`. There is an example that writes to files in [examples/node.mjs](../examples/node.mjs).

When React or another framework hydrates HTML from a server, pass the same `id` on both sides. The value of `useId()` works as it is: `faceSvg(face, { id: useId() })`.

## 10. Use it with React or Vue

`import type {} from 'kirigao/react'` adds JSX types for both elements (React 19 or later).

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

When rendering on a server, pass `colors` as a JSON string, because objects do not survive in HTML: `<kirigao-face code={code} colors={JSON.stringify(colors)} />`

In Vue, pass `(tag) => tag.startsWith('kirigao-')` as `compilerOptions.isCustomElement`. Svelte needs no setup.

## 11. Build a face in code

Besides a code, a face can be passed as part numbers. Missing parts use the default.

```js
import { countOf, describeFace, faceSvg, partName, presetFace } from 'kirigao';

faceSvg({ front: 5, back: 7, glasses: 1 }); // bangs 5, back hair 7, glasses 1
faceSvg(presetFace(3)); // one of 24 sample faces (0–23)

countOf('glasses'); // 14, how many kinds of glasses there are
partName('glasses', 1); // 'Round'
partName('glasses', 1, 'ja'); // 'まる'
describeFace({ front: 5, back: 7, glasses: 1 }, 'ja'); // '髪は黒のまるい前髪とロング、…'
```

`describeFace` puts the face in words. Use it for alternative text (`label` or `alt`). Leave out `'ja'` to get English.

The names and numbers of the parts are in the [API reference](API.md#parts). The quickest way to find the numbers is to make a face in the editor and read `editor.face`.

## Troubleshooting

**Things around the face or the editor move until the script has loaded.** If the script loads late, set the sizes in CSS. They are then the same before and after loading.

```css
kirigao-face { width: 96px; }
kirigao-face:not(:defined) { display: inline-block; vertical-align: middle; aspect-ratio: 1; }
kirigao-editor { display: block; height: 640px; }
```

A `view="bust"` face is taller: use `aspect-ratio: 128 / 142` for it.

**The colors I changed are gone the next time I open the page.** Custom colors (`colors`) are not part of the face code. [Store them next to it](#4-save-the-face).

**The paper texture does not show in an `<img>`.** An SVG inside `<img>` cannot load other images. [Turn the texture into a data URL first](#8-add-paper-texture).

**The exported image has no paper texture.** The texture is on another site. [Keep it on your own site](#8-add-paper-texture). `toSVG()` does not pick up the `grain` attribute (see [5. Export an image](#5-export-an-image)).

**Nothing moves.** `look`, `blink` and `bounce` stop when the system asks for reduced motion.

**Will saved faces change when I update?** No. New parts are only ever added at the end of a list, so a saved code keeps its parts in later versions.

**What happens with a code that cannot be read?** `fromCode` returns `null`. The other cases are in the [API reference](API.md#invalid-values).
