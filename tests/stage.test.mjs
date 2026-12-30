// 役割: 舞台（エディタの大きな絵）に写す範囲の契約テスト。絵の枠（100×100）より広く写しても、紙が四角く切れて見えないことを確かめる。
//   確かめること: ①写す範囲は枠をふくみ、下は肩の紙の下のはし ②髪・帽子・服のどれも、写す範囲の左右と上のはしに届かない ③肩の紙の外のふちに、縦にまっすぐ切った所が無い
//     ④服の柄・重ねる紙が、枠の下（舞台が見せうる所）でとぎれない ⑤髪・ひげ・かぶり物の紙が、枠の下で平らに切れて終わらない
// 使い方: node --test tests/stage.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { STAGE, VIEW_STAGE } = await import('../src/core/spec.ts');
const { faceArt } = await import('../src/core/draw.ts');
const { BASE, countOf } = await import('../src/core/code.ts');
const { paint } = await import('../src/audit/auditPaint.ts');
const { wear } = await import('../src/core/wear.ts');
const { flip, pathPoints } = await import('../src/core/geom.ts');

/** 髪も帽子も無い顔（ほかの紙に隠れずに、1つのパーツだけを見る） */
const BARE = { ...BASE, front: 0, back: 0, hat: 0 };
/** 枠の下端・肩の紙の下のはし（base.ts の SHOULDER） */
const FRAME_END = 100;
const PAPER_END = 130;
/**
 * 舞台が見せうる下の限り: 116 ＋ 動きの行きすぎの余裕 4。
 * 調整の上限を上げるときは、ここも上げる
 */
const SHOWN_END = 120;
/** 舞台に写す範囲の左右と上をふくむ正方形（塗り分けは正方形で塗る）。下は枠の下端 */
const SQUARE = { x: STAGE.x, y: 100 - STAGE.w, span: STAGE.w };
/** 紙のある画素（どの層でも）。戻り値: (px, py) → 紙があるか・1辺の画素の数 */
function silhouette(face, res) {
  const p = paint(faceArt(face), res, SQUARE);
  return { size: p.size, has: (px, py) => p.top[py * p.size + px] !== -1 };
}

test('舞台に写す範囲は、絵の枠をふくむ。左右は対称・下は肩の紙の下のはし（舞台は枠の下の胸まで見せる。紙の無い所は写さない）', () => {
  assert.ok(STAGE.x <= 0 && STAGE.y <= 0 && STAGE.x + STAGE.w >= 100);
  assert.equal(STAGE.y + STAGE.h, PAPER_END, '下は 肩の紙の下のはし');
  assert.ok(SHOWN_END < PAPER_END);
  assert.equal(STAGE.x + STAGE.w / 2, 50, '左右は対称');
  assert.equal(VIEW_STAGE, `${STAGE.x} ${STAGE.y} ${STAGE.w} ${STAGE.h}`);
});

test('髪・帽子・服のどれも、舞台に写す範囲の左右と上のはしに届かない（はしで切れて見えない。影の分 1 をあける）', () => {
  const RES = 2;
  const SHADOW = 1;
  for (const part of ['back', 'front', 'hat', 'wear']) {
    for (let v = 0; v < countOf(part); v++) {
      for (let shape = 0; shape < countOf('shape'); shape++) {
        const { size, has } = silhouette({ ...BARE, shape, [part]: v }, RES);
        const top = Math.ceil((STAGE.y - SQUARE.y + SHADOW) * RES);
        const side = Math.ceil(SHADOW * RES);
        for (let py = 0; py < size; py++) {
          for (let px = 0; px < size; px++) {
            if (!has(px, py)) continue;
            const where = `${part} ${v}・輪郭 ${shape}: (${SQUARE.x + px / RES}, ${SQUARE.y + py / RES})`;
            assert.ok(py >= top, `上のはしに届く ${where}`);
            assert.ok(px >= side && px < size - side, `左右のはしに届く ${where}`);
          }
        }
      }
    }
  }
});

test('肩の紙の外のふちに、縦にまっすぐ切った所が無い（服18種。肩から下で、同じ横の位置が 2 以上続かない）', () => {
  const RES = 4;
  const RUN_MAX = 2 * RES;
  for (let wear = 0; wear < countOf('wear'); wear++) {
    const { size, has } = silhouette({ ...BARE, wear }, RES);
    // 肩の高さ（86）から枠の下端まで
    const from = Math.round((86 - SQUARE.y) * RES);
    for (const dir of [1, -1]) {
      let last = NaN;
      let run = 0;
      for (let py = from; py < size; py++) {
        let edge = dir === 1 ? size - 1 : 0;
        while (edge >= 0 && edge < size && !has(edge, py)) edge -= dir;
        assert.ok(edge >= 0 && edge < size, `服 ${wear}: 肩の紙が無い行 y = ${SQUARE.y + py / RES}`);
        run = edge === last ? run + 1 : 1;
        last = edge;
        assert.ok(run < RUN_MAX, `服 ${wear}: ${dir === 1 ? '右' : '左'}の肩が、x = ${SQUARE.x + edge / RES} で 縦にまっすぐ切れている（y = ${SQUARE.y + py / RES} まで ${run / RES} 続く）`);
      }
      // 枠の下端では、肩は枠の外まで続いている（枠のはしで終わらない）
      assert.ok(dir === 1 ? SQUARE.x + last / RES > 100 : SQUARE.x + last / RES < 0, `服 ${wear}: 肩が 枠の中で終わっている`);
    }
  }
});

/** 図形の下のはし（線の太さはふくめない） */
const bottomOf = (s) => (s.k === 'p' ? Math.max(...pathPoints(s.d).flat().map(([, y]) => y)) : s.k === 'c' ? s.y + s.r : s.y + s.ry);
/**
 * 枠の下に、布のはしが見えてよい紙（服の番号 → 層[番号]）。どれも輪郭の全部で1枚ずつ出る。ほかの紙・線は、その服でも枠で切らせない
 *   17 = マフラーのたれ2枚
 *   5 = パーカーの影を落とす紙・輪・ひも（輪が胸のまん中までたれて、枠のすぐ下で終わる。枠に切ってもらう形でなく、紙のふち）
 */
const LOOSE_PAPERS = { 5: ['front[0]', 'front[1]', 'front[3]'], 17: ['front[1]', 'front[2]'] };
/** 見えてよい「服 × 輪郭 × 紙」の組の数（パーカー3枚・マフラー2枚 × 輪郭 10） */
const LOOSE_COUNT = 50;
/** cutByFrame の 1 行から、高さをのぞいた「服・輪郭・紙」（体を下げた線は「の線」まで） */
const paperOf = (line) => line.replace(/ (が|の線が) .*$/, (_, how) => (how === 'が' ? '' : ' の線'));
/** 枠に切ってもらっている図形（体を下げる前の下のはしが、枠の下端 〜 舞台が見せうる下の限りの間）。戻り値: 「服・層・番号・下のはし」の一覧 */
function cutByFrame(kind, shape, made = wear(kind, '#336699', shape)) {
  const out = [];
  // under（肩の紙の下のシャツ・Tシャツ）は、首まわりの切りこみ（101 までに閉じる）からしか見えないので数えない
  for (const [layer, list] of [['on', made.on], ['front', made.front]]) {
    list.forEach((s, i) => {
      const low = bottomOf(s) - (made.drop ?? 0);
      if (low >= FRAME_END && low < SHOWN_END) out.push(`服 ${kind}・輪郭 ${shape}: ${layer}[${i}] が ${low.toFixed(1)} で終わる`);
      // 線（面を塗らず、閉じていない図形: 柄・前立て・ふちどり）は、体を下げたあとの座標でも見る（枠の下端の近くで終わる線は、体を下げる輪郭で舞台に終わりが見える）
      else if (s.k === 'p' && !s.f && !/Z/i.test(s.d) && bottomOf(s) >= FRAME_END && bottomOf(s) < SHOWN_END) out.push(`服 ${kind}・輪郭 ${shape}: ${layer}[${i}] の線が 体を下げて ${bottomOf(s).toFixed(1)} で終わる`);
    });
  }
  return out;
}

test('服の柄・重ねる紙は、枠の中で終わるか、舞台が見せうる下の限りより下まで続く（枠に切ってもらう形が無い。服の全部 × 輪郭の全部。マフラーのたれ・パーカーの輪とひもだけは布のはし）', () => {
  const cut = [];
  for (let kind = 0; kind < countOf('wear'); kind++) {
    for (let shape = 0; shape < countOf('shape'); shape++) cut.push(...cutByFrame(kind, shape));
  }
  // 見のがすのは、記録した服 × 輪郭 × 紙の組だけ。1つの輪郭で1枚増えても減っても落ちる（服ごと・紙の種類ごとにまとめない）
  const loose = Object.entries(LOOSE_PAPERS).flatMap(([kind, papers]) => Array.from({ length: countOf('shape') }, (_, shape) => papers.map((paper) => `服 ${kind}・輪郭 ${shape}: ${paper}`)).flat());
  assert.deepEqual(cut.map(paperOf), loose);
  assert.equal(cut.length, LOOSE_COUNT);
});

test('検査が効いている ④: 直す前のネクタイ・シャツの前立ての線・ボーダーの線（下のはし 100 〜 102）は出る。枠の中で終わるボタン・ひもは出ない', () => {
  const made = (on, front = []) => ({ drop: 0, behind: [], under: [], on, front });
  const tie = { k: 'p', d: 'M48.4 90.4 H51.6 L53.4 101 H46.6 Z', f: '#000000' };
  const placket = { k: 'p', d: 'M50 89.6 V101', s: '#000000', w: 0.8 };
  const stripes = { k: 'p', d: 'M-16 90 H116 M-16 95 H116 M-16 100 H116', s: '#000000', w: 2.3 };
  const button = { k: 'c', x: 50, y: 93.4, r: 0.85, f: '#000000' };
  const cord = { k: 'p', d: 'M48 88 L47.6 97.6', s: '#000000', w: 0.8 };
  assert.equal(cutByFrame(0, 0, made([placket, stripes, button, cord], [tie])).length, 3);
  assert.deepEqual(cutByFrame(0, 0, made([button, cord])), []);
  // 線は、体を下げたあとの座標でも見る: 直す前のジャージの肩の白線（下げる前 98 → 輪郭 7 で 102.5）は出る
  const stripe = { k: 'p', d: 'M62.4 85.1 C74 87.1 88 91.5 93.4 102.5', s: '#ffffff', w: 1.4 };
  assert.equal(cutByFrame(10, 7, { ...made([stripe]), drop: 4.5 }).length, 1);
  assert.equal(cutByFrame(10, 0, made([{ ...stripe, d: 'M62.4 80.6 C74 82.6 88 87 93.4 98' }])).length, 0);
  // 体を下げる輪郭では、枠の中で終わる面（ボタン）が下がって 100 をこえても出ない（下げる前の座標で見る）
  assert.deepEqual(cutByFrame(5, 0, { ...made([{ ...button, y: 93.4 + 4.5 }]), drop: 4.5 }), []);
  // パーカーでも、表の紙でない線は出る（服ごと見のがさない）: いまの絵に線を1本足すと、足した線だけが増える
  const parka = wear(5, '#336699', 7);
  const more = cutByFrame(5, 7, { ...parka, on: [...parka.on, { k: 'p', d: `M51 ${90 + parka.drop} L52 ${98 + parka.drop}`, s: '#000000', w: 0.8 }] });
  assert.deepEqual(more.map(paperOf).filter((line) => !cutByFrame(5, 7).map(paperOf).includes(line)), [`服 5・輪郭 7: on[${parka.on.length}] の線`]);
});

/** 枠の下に見える、体・服のほかの紙（層ごと）の、平らな下のふちのいちばん長い長さ。戻り値: 「層・長さ・高さ」の一覧（長さ FLAT_MAX 以上だけ） */
const FLAT_MAX = 2;
function flatEnds(face, tag) {
  const RES = 4;
  const SQ = { x: -15, y: 0, span: PAPER_END };
  const art = faceArt(face);
  const p = paint(art, RES, SQ);
  const keys = art.groups.map((g) => String(g.key));
  const body = (k) => k === 'torso' || k === 'neck' || k.startsWith('wear');
  const worst = new Map();
  // 紙の下のはしの行は、写す範囲のはし（そこで切れてよい）なので見ない
  for (let py = Math.round((FRAME_END - SQ.y) * RES); py < p.size - 1; py++) {
    let run = 0;
    let prev = '';
    for (let px = 0; px < p.size; px++) {
      const t = p.top[py * p.size + px];
      const k = t < 0 ? '' : keys[t];
      if (!k || body(k)) {
        run = 0;
        prev = '';
        continue;
      }
      const below = p.top[(py + 1) * p.size + px];
      const edge = below < 0 || keys[below] !== k;
      run = edge && prev === k ? run + 1 : edge ? 1 : 0;
      prev = k;
      if (run > (worst.get(k)?.run ?? 0)) worst.set(k, { run, y: SQ.y + (py + 1) / RES });
    }
  }
  return [...worst].filter(([, w]) => w.run / RES >= FLAT_MAX).map(([k, w]) => `${tag}: ${k} が y = ${w.y} で 平らに ${(w.run / RES).toFixed(1)} 切れている`);
}

test('髪・ひげ・かぶり物の紙は、枠の下（100 〜 紙の下のはし）で平らに切れて終わらない（うしろ髪の全部 × 輪郭の全部・前髪・ひげ・かぶり物の全部。毛先は丸いかとがる・長い髪は紙の下のはしまで続く）', () => {
  const cut = [];
  for (const part of ['back', 'front', 'beard', 'hat']) {
    for (let v = 0; v < countOf(part); v++) {
      for (let shape = 0; shape < (part === 'back' ? countOf('shape') : 1); shape++) cut.push(...flatEnds({ ...BARE, shape, [part]: v }, `${part} ${v}・輪郭 ${shape}`));
    }
  }
  assert.deepEqual(cut, []);
});

test('左右に返す（flip）は、横線（H）も返す・たて線（V）はそのまま（H を返し忘れると、返した側だけ形がくずれる: 長い髪を下へのばしたときに起きた）', () => {
  const nums = (d) => (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  assert.deepEqual(nums(flip('M80 43 L80.8 101 V122 H71.6 V101 Z')), [20, 43, 19.2, 101, 122, 28.4, 101]);
  assert.deepEqual(nums(flip('M10 5 C20 6 30 7 40 8 Q45 9 50 10 Z')), [90, 5, 80, 6, 70, 7, 60, 8, 55, 9, 50, 10]);
});

/** 曲線を折れ線でたどる誤差のゆるし */
const EDGE_SLACK = 0.02;

