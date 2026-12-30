// 役割: かぶり物をかぶった絵・手本の前髪・反例の紙の足し方（形の決まりのテストの道具）
// 入出力: 下の export の1つずつに、測る物と単位を書いてある（座標は枠の座標。一辺 100）
import { SAMPLE } from '../../../src/audit/hatRules.ts';
import { BASE } from '../../../src/core/code.ts';
import { faceArt } from '../../../src/core/draw.ts';
import { FRONT_NAMES } from '../../../src/core/hairFront.ts';
import { HAT_NAMES } from '../../../src/core/hats.ts';
import { hiddenAs } from '../../../src/core/hatUnder.ts';
import { wornFace } from '../../../src/core/pairs.ts';

/** 見る うしろ髪と 輪郭（なし × まる・ロング × 逆三角・ボブ × 細い輪郭）。全部の組は 道具で 数える（指示書の 4,860 組） */
export const SEEN = [[0, 0], [6, 4], [3, 2]];
export const wornBy = (hat, front, back, shape) => faceArt({ ...BASE, hat, front, back, shape });
/** 決まり B の 手本: 同じ かぶり物・うしろ髪・輪郭で、同じ種類の もみあげの前髪（坊主・みじかい・くるくる）を しまった絵 */
export const sampleOf = (hat, front, back, shape) => {
  const worn = wornFace({ ...BASE, front, back });
  // 手本の うしろ髪は、その前髪で 描かれる うしろ髪（ソフトモヒカンは うしろ髪を 重ねない。pairs.ts）
  return SAMPLE[hiddenAs(worn.front, worn.back)] === front ? undefined : wornBy(hat, SAMPLE[hiddenAs(worn.front, worn.back)], worn.back, shape);
};
export const label = (hat, front, back, shape) => `${HAT_NAMES[hat]}（hat ${hat}）× ${FRONT_NAMES[front]}（front ${front}）× うしろ髪 ${back} × 輪郭 ${shape}`;
/** 絵の かぶり物の すぐ下に、枠の座標の 図形を 1 つ足す（反例の小道具。ここで作った 変わらない形だけを使う） */
export const plus = (art, key, d, f = '#30302c') => ({ ...art, groups: art.groups.flatMap((g) => (g.key === 'hat' ? [{ key, shapes: [{ k: 'p', d, f }] }, g] : [g])) });
export const box = (x, y, w, h) => `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
