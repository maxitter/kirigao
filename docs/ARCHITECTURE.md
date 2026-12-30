# Architecture

kirigao is plain TypeScript with no runtime dependencies. The core is pure functions that turn numbers into SVG; the web components are a thin layer on top.

## From a face to an SVG

```
Face { front: 5, back: 7, … }      code.ts      ⇄ 'f2' + 32 characters (see [Face codes](#face-codes))
  → wornFace                       pairs.ts     settle impossible combinations
  → faceArt                        draw.ts      build the shapes of each layer, in the order of layers.ts
  → artSvg                         svg.ts       add shadows and clipping, write the string
```

`faceArt` returns plain data (paths, circles, colors), so another renderer can replace `svg.ts`.

## Files

| | |
|---|---|
| `src/index.ts` | public API |
| `src/kit.ts` | `kirigao/kit`: building blocks for your own editor |
| `src/i18n.ts` | English names for every label and part |
| `src/elements.ts`, `src/elements/` | `<kirigao-face>` and `<kirigao-editor>` |
| `src/global.ts` | entry for the `<script>` build |
| **Data** (`src/core/`) | |
| `parts.ts` | the list of parts and how many kinds each has; the order defines the code format |
| `palette.ts` | colors, and the shades derived from them |
| `names.ts` | names of the kinds, collected from the drawing files |
| `spec.ts` | the editor's categories, pages, tiles and color rows |
| `hairSets.ts` | ready-made hairstyles (bangs + back hair) |
| `presets.ts` | the 24 sample faces |
| `random.ts` | random faces, and crowds without look-alikes |
| `palettes.ts` | ready-made palettes for a whole crowd |
| **Drawing** (`src/core/`) | |
| `layers.ts`, `paper.ts` | stacking order; shadows |
| `base.ts` | face shapes, ears, neck, shoulders |
| `features.ts` | eyes, brows, noses, mouths |
| `details/` | blush, moles, wrinkles, glasses, beards, earrings |
| `hairFront.ts`, `hairBack/`, `hairFlow/` | bangs, back hair, and the locks on top of both |
| `hats.ts`, `hatSide.ts`, `hatUnder.ts`, `hatFringe.ts` | hats, and how hair fits under them |
| `wear/`, `hoodFit.ts` | clothes |
| `pattern/` | how two parts meet: tags, measurements and the results written out ahead of time (see [How parts fit together](#how-parts-fit-together)) |
| `fit.ts` | measurements that keep features from touching |
| `geom.ts` | helpers for paths and shapes |
| `memo.ts`, `bounds.ts`, `extent.ts` | caching, dropping shapes outside the view, finding the top of the head |
| **Checks** | |
| `tools/fit.mjs` | `pnpm fit`: measures every pair and writes `pattern/readyData.ts` |
| `src/audit/` | paints faces to pixels and looks for broken drawings; used by the tests only |
| `tests/` | see below |

Each file starts with a comment on what it does and what goes in and out. The comments are in Japanese.

## How parts fit together

A part never checks another part's number. Where two parts meet, `src/core/pattern/` decides how, from two things only: **tags** that a part gives itself, and **sizes measured from its shape**. A new part therefore works with the existing ones without touching their code. `tests/rules/no-pair-numbers.part.test.mjs` fails if a number of another part is written into `src/core/`.

| `src/core/pattern/` | |
|---|---|
| `wornData.ts` | tags: how bangs and back hair behave under a hat, how a hat sits |
| `sideData.ts` | tags: how bangs end at the side, where back hair covers the head |
| `worn.ts`, `wornLine.ts` | bangs under a hat: show them (lowered a little if needed) or put them away |
| `seat.ts`, `seatFace.ts`, `seatLine.ts`, `seatSpace.ts` | where a hair clip, band or crown goes on the hair |
| `topSeat.ts`, `topStand.ts`, `topLine.ts` | where a bun goes on top of the bangs |
| `side.ts` | the line that bangs and back hair share at the temple |
| `strandCloth.ts`, `strandGrid.ts` | whether a hood would show as a thin strip beside hanging hair |
| `ready.ts`, `readyData.ts` | the measured results, read while drawing |

The rules behind the numbers are in [DESIGN.md](DESIGN.md).

### Measured ahead of time

Measuring one pair takes from a few to tens of milliseconds, too long to do while someone is tapping through hairstyles. So the results are written to a file:

```
tags + shapes → pnpm fit (tools/fit.mjs) → readyData.ts → ready() in ready.ts → draw.ts
```

- `readyData.ts` is generated. Never edit it by hand. It lists only the pairs whose result differs from the usual one.
- Run `pnpm fit` after adding a part or changing a shape, a tag or a rule in `pattern/`. `tests/rules/ready.part.test.mjs` measures everything again and fails if the file is out of date.
- A part that is not in the file yet is measured on the spot, so the drawing is right even before `pnpm fit`, only slower.

## Face codes

`f2` holds the first 32 parts, one base-36 character each, so up to 36 kinds per part. This layout is frozen. A face that does not fit (a kind numbered 36 or higher, or a part added after the first 32) is written as `f3`, with two characters per part. Faces that fit are always written as `f2`, so their codes never change. An `f3` code from before a part was added is shorter; the missing part gets its default. Both are read and written by `codec` in `code.ts`.

## Coordinates

Shapes are drawn in one of four spaces, set per layer: `frame` (the 100 × 100 picture), `head` (a round head, stretched into place), `hair` (the head, slightly larger) and `part` (centered on the eye, nose, mouth or lens).

## Caching

Inside the library, `faceArt` in `draw.ts` reuses finished parts: the same face returns the same object while it is cached. Never modify what it returns. The public `faceArt` returns a copy, which is yours to change.

## Building your own editor

```js
import { faceSvg, randomFace } from 'kirigao';
import { CATEGORIES, markOf, pickFace, shownOf, tileFace, tileView, tr } from 'kirigao/kit';

let face = randomFace();
const page = CATEGORIES[0].pages[1]; // Hair › Bangs
if (page.kind !== 'tiles') throw new Error('not a page of tiles');

const marked = markOf(face, page.part); // the tile to highlight
for (const i of shownOf(face, page.part, page.names.length)) {
  const svg = faceSvg(tileFace(face, page, i), { size: 96, view: tileView(page, i) });
  const label = tr(page.names[i], 'en', page.part);
  // on click: face = pickFace(face, page.part, i);
}
```

- `CATEGORIES` has three kinds of pages: `tiles` (pick one kind), `sets` (whole hairstyles: `hairSetTileFace`, `pickHairSet`, `hairSetOf`) and `adjust` (sliders from 0 to 6, with 3 in the middle).
- `shownOf` leaves out tiles that would look the same as another one.
- Use `pickFace` rather than setting the number yourself. It also adjusts the hair when the new part would otherwise be hidden.

## Tests

Node.js 22.18 or later runs the TypeScript directly, so the tests need no build.

| | |
|---|---|
| `pnpm check` | types, including tags you forgot to write |
| `pnpm test:quick` | the public API, unchanged drawings (`golden`), and the rules for layers, shapes and pairs; under a minute |
| `pnpm test:part` | the design rules, one part at a time; one or two minutes. Run it for every new part |
| `pnpm test:pair` | the design rules that need two parts; a few minutes |
| `pnpm test:browser` | the web components in a headless Chromium; about 10 seconds |
| `pnpm test:consumer` | the packed library in an empty project: types, imports, links in the docs (downloads TypeScript) |
| `pnpm test` | everything, including the audits: over a hundred thousand faces painted and checked; several minutes |

What each step can and cannot catch is described in [DESIGN.md](DESIGN.md#7-点検は3段). [FAILURES.md](FAILURES.md) lists every past drawing failure and the test that stops it.
