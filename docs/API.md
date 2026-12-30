# API reference

The functions, options and attributes. Steps and code examples are in the [Guide](GUIDE.md).

[日本語](API.ja.md) · [Guide](GUIDE.md) · [README](../README.md)

- [Functions](#functions)
- [Options](#options)
- [Parts](#parts)
- [`<kirigao-face>`](#kirigao-face)
- [`<kirigao-editor>`](#kirigao-editor)
- [Colors](#colors)
- [Paper texture](#paper-texture)
- [Face codes](#face-codes)
- [Invalid values](#invalid-values)
- [Building your own editor](#building-your-own-editor)

## Functions

```js
import { faceSvg, randomFace } from 'kirigao';

const svg = faceSvg(randomFace(), { size: 240 });
```

With the script tag, the same functions are in `kirigao`, as in `kirigao.randomFace()`.

A face can be passed as a code (`'f2…'`), a full `Face`, or just the parts you care about: `{ front: 5, back: 7, glasses: 1 }`. Missing parts use the default.

| Function | Returns |
|---|---|
| `faceSvg(face, options?)` | SVG string |
| `faceDataUrl(face, options?)` | data URL for `<img src>` or CSS `url()` |
| `randomFace(rand?)` | a random face |
| `randomFaces(count, { avoid?, rand? }?)` | an array of faces that do not look like each other side by side; pass the ones already on screen as `avoid` |
| `presetFace(n)` | one of 24 sample faces (`0`–`23`) |
| `toCode(face)` / `fromCode(code)` | code / face (`null` if the code is not valid) |
| `toFace(face)` | a complete `Face` (throws if the code is not valid) |
| `partName(part, n, lang?)` | the name of a part, in `'en'` or `'ja'`; an empty string for positions, sizes and numbers out of range |
| `describeFace(face, lang?)` | the face in words, for alternative text |
| `countOf(part)` | how many kinds a part has |
| `paletteColors(face, palette)` | the colors of that face, matched to a palette (see [Colors](#colors)) |
| `inlineImage(url)` | an image as a data URL (`Promise`; see [Paper texture](#paper-texture)) |
| `faceArt(face, options?)` | the shapes and colors of each layer, for your own renderer |

## Options

For `faceSvg` and `faceDataUrl`.

| Option | Default | What it does |
|---|---|---|
| `size` | `240` | width in px |
| `view` | `'portrait'` | `'portrait'`, `'closeup'` (small icons), `'bust'` (down to the chest) or a `viewBox` string |
| `colors` | | custom colors, see [Colors](#colors) below |
| `background` | `true` | `false` for a transparent background |
| `blink` | `false` | draw the eyes closed |
| `title` | | accessible name; without it the image is decorative |
| `fluid` | `false` | leave out `width` and `height` and fill the container |
| `grain` | | URL of a paper texture, such as `assets/paper-grain.png`; it is glued to each sheet of paper (hair, face, clothes), not to the screen |
| `layers` | `false` | wrap each paper layer in `<g data-layer="…">` for your own animation, as in [layers.html](../examples/layers.html) |
| `id` | unique (`k` in `faceDataUrl`) | prefix for IDs inside the SVG; use a different one for each picture on a page |

When React or another framework hydrates HTML from a server, pass the same `id` on both sides. The value of `useId()` works as it is: `faceSvg(face, { id: useId() })`.

## Parts

Numbers start at `0`. For things that can be left off, such as bangs, glasses and hats, `0` means none. `partName('glasses', 1)` gives the name (`partName('glasses', 1, 'ja')` in Japanese) and `countOf('glasses')` the count. The quickest way to find the numbers is to make a face in the editor and read `editor.face`.

| Name | Part | Numbers | Name | Part | Numbers |
|---|---|---|---|---|---|
| `front` | bangs | 0–35 | `back` | back hair | 0–35 |
| `hairColor` | hair color | 0–15 | `hat` | headwear | 0–19 |
| `hatColor` | headwear color | 0–15 | `shape` | face shape | 0–9 |
| `skin` | skin color | 0–9 | `ear` | ears | 0–2 |
| `brow` | eyebrows | 0–13 | `eye` | eyes | 0–23 |
| `nose` | nose | 0–9 | `mouth` | mouth | 0–19 |
| `cheek` | blush, freckles | 0–6 | `mole` | mole | 0–7 |
| `line` | lines | 0–5 | `glasses` | glasses | 0–13 |
| `glassesColor` | frame color | 0–7 | `beard` | beard | 0–12 |
| `earring` | earrings | 0–5 | `wear` | clothes | 0–21 |
| `wearColor` | clothes color | 0–15 | `bg` | background color | 0–15 |

Positions and sizes are `browY`, `browTilt`, `eyeY`, `eyeGap`, `eyeSize`, `eyeTilt`, `noseY`, `noseSize`, `mouthY` and `mouthSize`, from `0` to `6`, with `3` as the default.

## `<kirigao-face>`

The tag that shows one face. Load it with the script tag, or `import 'kirigao/elements'`.

```html
<kirigao-face code="f29b60a070633m33336331331001100k4c" view="closeup" look blink bounce label="Alice" style="width: 96px; border-radius: 50%"></kirigao-face>
```

| Attribute | What it does |
|---|---|
| `code` | the face to show |
| `view` | same as the `view` option |
| `look` | follow the pointer; look around slowly on touch screens |
| `blink` | blink now and then |
| `bounce` | bounce when the face or its colors change |
| `grain` | URL of a paper texture |
| `no-background` | transparent background |
| `label` | accessible name |
| `colors` | custom colors as JSON |

Set the size with CSS `width` (default `120px`). The height follows from `view`, so do not set it. If the script loads late, set the size and reserve the space: `kirigao-face { width: 96px } kirigao-face:not(:defined) { display: inline-block; vertical-align: middle; aspect-ratio: 1 }` (for `bust`, `aspect-ratio: 128 / 142`).

The `code`, `face` and `colors` properties can be read and written, so can `look`, `blink` and `bounce`, and `pop()` bounces once. `::part(face)` is the frame and `::part(person)` the person in it.

`look`, `blink` and `bounce` only animate faces that are on screen. All motion stops when the system asks for reduced motion.

## `<kirigao-editor>`

The screen for picking parts and making a face.

| Kind | Names |
|---|---|
| Attributes | `code`, `colors` (JSON), `for` (id of a `<kirigao-face>` to connect), `name` and `disabled` (in forms), `lang` (`en` / `ja`; if left out, the `lang` of the page, then the language of the browser), `theme` (`light` / `dark` / `auto`, the default, which follows the system), `grain` |
| Properties | `code`, `face`, `colors`, `name`, `disabled`, `form`, `canUndo`, `canRedo` |
| Methods | `random()`, `undo()`, `redo()`, `reset()`, `toSVG(options?)` (without the texture of the attribute), `await toBlob({ size, type, grain })` (without `grain`, it keeps the texture of the attribute; `''` leaves it out; `type` is `image/png`, `image/jpeg`, `image/webp` (not in Safari) or `image/svg+xml`) |
| Events | `change` once per choice (for `random()`, when the shuffle ends), `input` while a slider or color is moving; `detail` is `{ code, face, colors }` |
| Parts | `::part(stage)`, `::part(panel)` |

The editor follows the size you give it. Without a height, it is `600px` tall when it is 720px wide or more and `640px` when it is narrower (never less than `400px`). If the script loads late, give it a height so the page does not jump: `kirigao-editor { display: block; height: 640px }`.

**Matching your design.** CSS variables change the colors, the corner radius and the font.

| CSS variable | What it changes |
|---|---|
| `--kirigao-bg` | the color of the outermost surface |
| `--kirigao-panel` | the color of the panel where parts are picked |
| `--kirigao-tile` | the color of tiles and buttons |
| `--kirigao-ink` | the color of text and icons |
| `--kirigao-accent` | the color that marks what is selected (default: the same as `--kirigao-ink`) |
| `--kirigao-radius` | the outer corner radius (default `28px`); tiles and buttons keep theirs |
| `--kirigao-font` | the font |

```css
kirigao-editor {
  --kirigao-accent: #d9414e;
  --kirigao-radius: 16px;
}
```

**Connected to a face.** `for` keeps an editor and a `<kirigao-face>` in step, in both directions: pick something and the face changes; set `code` or `colors` on the face and the editor follows. The face can also be added or replaced later.

When they connect, the editor starts from the `code` of the face on the page. If that face has no `code`, if the editor has its own `code`, or if someone has already picked something, the editor's face is used instead. `colors` start from the ones on the face (none, if the face has none); if the editor has its own `colors`, or someone has already picked something, the editor's are used.

**In a form.** With a `name`, the editor is submitted like any other field. The code goes to `name`, and custom colors, if any, to `name-colors` as JSON.

**Types.** `import type {} from 'kirigao/react'` adds JSX types for both elements (React 19 or later). Types such as `KirigaoEditor` and `EditorDetail` are in `kirigao/elements`.

## Colors

Each face picks its colors from built-in palettes. Pass `#rgb` or `#rrggbb` in `colors` to override any of them; shadows, brows and lips follow.

| Key of `colors` | What changes |
|---|---|
| `skin` | skin |
| `hair` | hair |
| `hat` | headwear |
| `wear` | clothes |
| `glasses` | glasses |
| `background` | background |

Custom colors are not part of the face code, so store them next to it.

`paletteColors(face, palette)` returns the `colors` of that face, matched to a palette. For `palette`, pass a built-in name or your own palette.

- Built-in palettes (`PALETTES`): `soda`, `sunset`, `neon`, `milk`, `forest`, `riso`, `indigo` and `ink`
- Your own palette: an array of colors for each of the five keys below

| Palette key | Colors to put in |
|---|---|
| `skin` | skin colors, light to dark |
| `hair` | hair colors |
| `cloth` | colors of clothes and hats |
| `glasses` | frame colors |
| `background` | background colors |

## Paper texture

Pass the URL of the bundled `assets/paper-grain.png` (`kirigao/paper-grain.png` in the package) as `grain` to show the fibers of the paper.

- An SVG inside `<img>` or a CSS background cannot load other images. For `faceDataUrl`, turn the texture into a data URL first with `await inlineImage(url)`.
- To export images (`toBlob()`, `inlineImage()`), keep the texture on the same site as the page. A browser does not let a page read an image from another site unless that site allows it: `toBlob()` then exports without the texture of the attribute and warns in the console. An image passed as `toBlob({ grain })`, and `inlineImage()`, throw instead.
- `grain` is loaded like any image, so do not pass on a URL that a visitor typed in.

## Face codes

A code is `f2` followed by 32 characters, one per part. It is safe in URLs, file names and databases. Leave room for longer codes when you store them: a part added in a later version may need up to two characters per part (`f3`). A version that does not know a code returns `null` from `fromCode`.

New parts are only ever added at the end of a list, so **a saved code keeps its parts in later versions**.

## Invalid values

| What you passed | What happens |
|---|---|
| A code from outside | `fromCode` returns `null` for anything it cannot read, and never throws. Check saved data with it |
| A code or option passed to the other functions | a code that cannot be read, or a value that is not valid (`size`, `view`, `id`, a color, a palette name and so on), throws a `TypeError`. An empty color and a color under an unknown name are ignored |
| A part number out of range | uses the nearest number, with a warning in the console. `partName` returns an empty string |
| Attributes and properties of the web components | never throw. A code that cannot be read shows the default face in `<kirigao-face>` and is ignored by `<kirigao-editor>`. A `view` that is not valid becomes `portrait`, and `colors` that are not valid JSON become no custom colors. All of these warn in the console |

## Building your own editor

To build your own editor, use the building blocks in `kirigao/kit`. They are described in [ARCHITECTURE.md](ARCHITECTURE.md).
