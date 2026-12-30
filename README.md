[![Paper-cut portraits made with kirigao](demo/assets/hero.jpg)](https://maxitter.github.io/kirigao/)

# kirigao

**Paper-cut portrait avatars as pure SVG.** Pick the hair, the eyes, the glasses, the clothes: 238 hand-drawn parts, stacked like sheets of paper. Drop in the ready-made editor and people can make their own. Every face fits in a 34-character code. Zero dependencies.

[Demo](https://maxitter.github.io/kirigao/) · [Guide](docs/GUIDE.md) · [API reference](docs/API.md) · [日本語](README.ja.md)

![Layer the paper, get a portrait. Sheets for the hair, the face, the glasses and the clothes float one above the other](docs/images/layers.en.jpg)

Hair, glasses, clothes: all of it paper. Just layer the pieces, and it’s done in no time.

![Plenty of parts, for any face. A row of sample parts and a finished portrait](docs/images/parts.en.jpg)

238 parts. About 59 quadrillion combinations. You can absolutely make a face just like yours.

![It’s SVG, so color it freely. Palette swatches and a crowd of portraits wearing the same palette](docs/images/colors.en.jpg)

Match the world of your site or app. Change it to any color you like.

[![The face editor: the portrait on the left, tiles of parts to pick on the right](docs/images/editor.en.jpg)](https://maxitter.github.io/kirigao/demo/editor.html)

An editor is included. Drop it in, and people can make their own face.

## Quick start

One script tag, no build step:

```html
<!doctype html>
<script src="https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/dist/kirigao.global.js"></script>

<kirigao-face id="me" code="f29b60a070633m33336331331001100k4c" look blink bounce></kirigao-face>
<kirigao-editor for="me"></kirigao-editor>
```

`<kirigao-face>` follows the pointer and blinks. Pick something in `<kirigao-editor>`, and the face named by `for` changes with it.

With a bundler or Node.js, install it from GitHub (it is not on npm yet):

```sh
npm install github:maxitter/kirigao
```

```js
import { faceSvg, randomFace } from 'kirigao';

const svg = faceSvg(randomFace(), { size: 240 });
```

## How to use

Start from what you want to do. Each one comes with code you can copy and run as it is.

| What you want to do | What to use |
|---|---|
| [Show a face](docs/GUIDE.md#1-show-a-face) | `<kirigao-face>` |
| [Add motion](docs/GUIDE.md#2-add-motion) | `look`, `blink`, `bounce` |
| [Let people make their own](docs/GUIDE.md#3-let-people-make-their-own) | `<kirigao-editor>` |
| [Save the face](docs/GUIDE.md#4-save-the-face) | the `change` event, face codes |
| [Export an image](docs/GUIDE.md#5-export-an-image) | `toBlob()`, `faceDataUrl()` |
| [Show a crowd](docs/GUIDE.md#6-show-a-crowd) | `randomFaces()` |
| [Change the colors](docs/GUIDE.md#7-change-the-colors) | `colors`, `paletteColors()` |
| [Add paper texture](docs/GUIDE.md#8-add-paper-texture) | `grain` |
| [Draw on a server or in Node.js](docs/GUIDE.md#9-draw-on-a-server-or-in-nodejs) | `faceSvg()` |
| [Use it with React or Vue](docs/GUIDE.md#10-use-it-with-react-or-vue) | `kirigao/react` |
| [Build a face in code](docs/GUIDE.md#11-build-a-face-in-code) | `presetFace()`, `partName()` |

Working examples (to copy one into your own page, change the `src` of the script to the URL above):

- [wall.html](examples/wall.html): a crowd that follows the pointer and changes, one face at a time
- [form.html](examples/form.html): the editor in a form, with a live portrait
- [layers.html](examples/layers.html): the paper layers in 3D
- [editor.html](examples/editor.html), [face.html](examples/face.html), [node.mjs](examples/node.mjs): the basics

## Documentation

| Document | What is in it |
|---|---|
| [Guide](docs/GUIDE.md) | steps and code examples for each thing you want to do |
| [API reference](docs/API.md) | the functions, options, attributes and parts |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | how it works inside, and the building blocks for your own editor |
| [CHANGELOG.md](CHANGELOG.md) | the history of changes |

## Size and support

- `kirigao` (drawing only): about 103 KB gzipped. `kirigao.global.js` (everything, with the editor): about 112 KB gzipped.
- ES2022: current Chrome, Edge, Firefox and Safari, and Node.js 18 or later. The components need a browser; the drawing functions do not.

## Contributing

Want to add a hairstyle or a pair of glasses? [CONTRIBUTING.md](CONTRIBUTING.md) walks through one from start to finish. The drawing rules are in [docs/DESIGN.md](docs/DESIGN.md).

## License

Free for noncommercial use, under the [PolyForm Noncommercial License 1.0.0](LICENSE). You can use it, change it and share it, for example in hobby projects, for study, or at a school or a nonprofit. When you share it, changed or not, you must include the license (or a link to it) and the `Required Notice` line, which names [@purototaipucom](https://x.com/purototaipucom) as the original author and links back here.

**The face images you make are free to use, at work too**, with no credit needed: profile pictures, business cards, social media, videos, company documents, ads. The one exception is selling the images themselves, for example as stickers, merchandise, stock images or NFTs.

**Please get in touch first** if you want to sell the images, or to use kirigao itself commercially (for example, putting the editor or the drawing functions into a product or a company’s service): [open an issue](https://github.com/maxitter/kirigao/issues) and say what you would like to do. (Issues are public, so leave out anything confidential.)

This is a summary. The [LICENSE](LICENSE) file is what applies.
