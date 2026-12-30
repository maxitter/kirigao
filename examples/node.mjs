// Write a random face to an SVG file: node examples/node.mjs face.svg
// In your own project, import from 'kirigao' instead.
import { writeFileSync } from 'node:fs';
import { faceSvg, randomFace, toCode } from '../dist/index.js';

const [file = 'face.svg'] = process.argv.slice(2);
const face = randomFace();

writeFileSync(file, faceSvg(face, { size: 512 }));
console.log(`${file}  ${toCode(face)}`);
