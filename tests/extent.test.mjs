// 役割: faceTop（似顔絵のいちばん上の高さ）の契約テスト。大きく写すときは、この値を信じて頭の上を画面に収めるので、実際に塗った絵と突き合わせる。
//   確かめること: ①実際より下だと言わない（髪・帽子の上が切れない）②上へ見積もりすぎない（顔が小さくなりすぎない）③BARE_TOP は髪も帽子も無い顔の値
//     ④曲線の頂点は式で求める（細かく分けて測った値より下を言わない。差は 0.001 以内）
// 使い方: node --test tests/extent.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { STAGE } = await import('../src/core/spec.ts');
const { faceArt } = await import('../src/core/draw.ts');
const { BASE, countOf } = await import('../src/core/code.ts');
const { paint } = await import('../src/audit/auditPaint.ts');
const { BARE_TOP, faceTop, pathTop } = await import('../src/core/extent.ts');
const { pathPoints } = await import('../src/core/geom.ts');
const { matOf } = await import('../src/core/bounds.ts');

const BARE = { ...BASE, front: 0, back: 0, hat: 0 };
const RES = 4;
/** 枠より広い正方形（舞台に写す範囲をふくむ。下は枠の下端） */
const SQUARE = { x: STAGE.x, y: 100 - STAGE.w, span: STAGE.w };
/** 実際より下だと言ってよい量・上へ見積もってよい量 */
const LOW_MAX = 0.1;
const HIGH_MAX = 0.6;

/** 実際に塗った絵のいちばん上（紙のあるいちばん上の画素の、中心の高さ。塗りは画素の中心で決まる） */
function paintedTop(face) {
  const { top, size } = paint(faceArt(face), RES, SQUARE);
  const first = top.findIndex((v) => v !== -1);
  assert.ok(first >= size, '塗る範囲の上のはしに届いている');
  return SQUARE.y + (Math.floor(first / size) + 0.5) / RES;
}
function check(patch) {
  const face = { ...BARE, ...patch };
  const [said, real] = [faceTop(face), paintedTop(face)];
  const where = `${JSON.stringify(patch)}: faceTop ${said.toFixed(2)}・塗った上 ${real.toFixed(2)}`;
  assert.ok(said <= real + LOW_MAX, `実際より下だと言っている（切れる） ${where}`);
  assert.ok(real - said <= HIGH_MAX, `上へ見積もりすぎ ${where}`);
}
const each = (part, fn) => {
  for (let v = 0; v < countOf(part); v++) fn(v);
};

for (const [part, name] of [['back', 'うしろ髪'], ['front', '前髪'], ['hat', '帽子・かざり']]) {
  test(`${name}の全部 × 輪郭の全部: 塗った絵の いちばん上と合う`, () => {
    each('shape', (shape) => each(part, (v) => check({ shape, [part]: v })));
  });
}

test('帽子の全部 × 髪の代表: 帽子で切り落とした髪も、帽子の上に出る髪も、塗った絵と合う', () => {
  each('hat', (hat) => {
    for (let v = 1; v < countOf('front'); v += 5) check({ hat, front: v });
    for (let v = 1; v < countOf('back'); v += 5) check({ hat, back: v });
  });
});

test('BARE_TOP は、髪も帽子も無い顔のいちばん上。髪や帽子を付けて、これより下がることは無い', () => {
  let bare = Infinity;
  each('shape', (shape) => (bare = Math.min(bare, faceTop({ ...BARE, shape }))));
  assert.ok(Math.abs(BARE_TOP - bare) < 1e-9, `${BARE_TOP} / ${bare}`);
  for (const part of ['shape', 'back', 'front', 'hat']) each(part, (v) => assert.ok(faceTop({ ...BARE, [part]: v }) <= BARE_TOP + 1e-9, `${part} ${v}`));
});

test('服・目鼻・ひげ・めがね・耳は、いちばん上を変えない（変えるのは髪と帽子だけ）', () => {
  for (const part of ['wear', 'eye', 'brow', 'beard', 'glasses', 'ear', 'earring', 'line', 'skin']) each(part, (v) => assert.equal(faceTop({ ...BARE, [part]: v }), BARE_TOP, `${part} ${v}`));
});

test('曲線の頂点は式で求める: 髪・帽子の全部のパスで、とても細かく分けて測った上端より下を言わない（点の間に落ちた頂点を見のがさない）。差は 0.001 以内', () => {
  /** とても細かく分けて測った上端（本当の上端より、わずかに下） */
  const dense = (d, ax, ay) => {
    let top = Infinity;
    for (const loop of pathPoints(d, 2000)) for (const [x, y] of loop) top = Math.min(top, ax * x + ay * y);
    return top;
  };
  let paths = 0;
  const seen = new Set();
  for (const [part, shape] of [['front', 7], ['back', 7], ['hat', 0], ['front', 0]]) {
    each(part, (v) => {
      for (const g of faceArt({ ...BARE, shape, [part]: v }).groups) {
        const m = matOf(g.t);
        if (!m) continue;
        for (const sh of g.shapes) {
          if (sh.k !== 'p' || seen.has(sh.d + g.t)) continue;
          seen.add(sh.d + g.t);
          const [said, real] = [pathTop(sh.d, m[1], m[3]), dense(sh.d, m[1], m[3])];
          assert.ok(said <= real + 1e-9, `下を言っている: ${part} ${v} ${g.key} ${said} / ${real}`);
          // 円弧は、点の間のふくらみの分だけ上へ見積もる（半径 × 0.0003）
          assert.ok(real - said <= (/A/.test(sh.d) ? 0.05 : 0.001), `上へ見積もりすぎ: ${part} ${v} ${g.key} ${said} / ${real}`);
          paths++;
        }
      }
    });
  }
  assert.ok(paths > 300, `測ったパスの数 ${paths}`);
  // おもなが × かきあげ: 16 等分の点で測ると、頂点が 0.009 下に見える
  const d = faceArt({ ...BARE, shape: 7, front: 35 }).groups.find((g) => g.key === 'hairFront');
  const m = matOf(d.t);
  const top = Math.min(...d.shapes.filter((sh) => sh.k === 'p').map((sh) => pathTop(sh.d, m[1], m[3]) + m[5] - (sh.s ? ((sh.w ?? 1) / 2) * Math.hypot(m[1], m[3]) : 0)));
  assert.ok(Math.abs(faceTop({ ...BARE, shape: 7, front: 35 }) - top) < 1e-9);
  // 半径が足りない円弧（半径 1 → 届く大きさ 40 に広がる）。広げる前の半径で点の間のふくらみを見積もると、0.0104 下になる
  const arc = pathTop('M10 51 A1 1 0 0 1 90 49 Z', 0, 1);
  assert.ok(arc <= 9.987502 + 1e-6 && arc > 9.987502 - 0.06, `円弧の上端 ${arc}`);
});

