// 役割: 似顔絵の「紙の重なり」の契約テスト。重なりの表（layers.ts）の決まりと、描画の組み立て（draw.ts）が表のとおりに並べていることを確かめる。
// 使い方: node --test tests/layers.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { LAYERS, ORDER_RULES } = await import('../src/core/layers.ts');
const { faceArt } = await import('../src/core/draw.ts');
const { presetFace } = await import('../src/core/presets.ts');
const { randomFace } = await import('../src/core/random.ts');
const { back, BACK_NAMES } = await import('../src/core/hairBack.ts');
const { FRONT_NAMES, CAP_Y } = await import('../src/core/hairFront.ts');
const { pathPoints } = await import('../src/core/geom.ts');
const { SMALL_MIN_LIFT } = await import('../src/core/paper.ts');
const { artSvg } = await import('../src/core/svg.ts');

const index = new Map(LAYERS.map((d, i) => [d.key, i]));
const faces = [...Array.from({ length: 24 }, (_, i) => presetFace(i)), ...Array.from({ length: 300 }, () => randomFace())];
// 帽子・めがね・ひげ・耳かざり・長い髪を全部のせた顔（層がいちばん多く出る）
faces.push({ ...presetFace(1), hat: 5, glasses: 2, beard: 3, earring: 1, back: 7, front: 2, wear: 3 });

test('層の名前は重ならない。浮きは 0〜2.4', () => {
  assert.equal(index.size, LAYERS.length);
  for (const d of LAYERS) assert.ok(d.lift >= 0 && d.lift <= 2.4, `${d.key} の lift ${d.lift}`);
});

test('守る決まり（下の層 → 上の層）が、表の並びで成り立つ', () => {
  for (const [below, above, why] of ORDER_RULES) {
    assert.ok(index.has(below) && index.has(above), `決まりの層が表に無い: ${below} / ${above}`);
    assert.ok(index.get(below) < index.get(above), `${below} は ${above} より下（${why}）`);
  }
});

test('どの層も、守る決まりのどれかに出てくる（決まりの無い層を作らない）', () => {
  const named = new Set(ORDER_RULES.flatMap(([below, above]) => [below, above]));
  for (const d of LAYERS) assert.ok(named.has(d.key), `${d.key} の決まりが無い`);
});

test('毛束の層は、土台の層のすぐ上にあり、土台と同じ座標・同じ切り抜き', () => {
  for (const d of LAYERS.filter((x) => x.base)) {
    const base = LAYERS[index.get(d.base)];
    assert.equal(index.get(d.key), index.get(d.base) + 1, `${d.key} は ${d.base} のすぐ上`);
    assert.equal(d.space, base.space);
    assert.equal(d.clip, base.clip);
  }
});

test('描画は、表の順に並べる。浮き・1枚ずつの影・切り抜きも表のとおり', () => {
  let seen = 0;
  for (const face of faces) {
    const art = faceArt(face);
    let last = -1;
    for (const g of art.groups) {
      const i = index.get(g.key);
      assert.ok(i !== undefined, `表に無い層: ${g.key}`);
      assert.ok(i > last, `${g.key} の位置が表の順と違う`);
      last = i;
      const d = LAYERS[i];
      assert.equal(g.lift ?? 0, d.lift, `${g.key} の lift`);
      assert.equal(Boolean(g.each), Boolean(d.each), `${g.key} の each`);
      // 帽子より下だけ描く切り抜きは、帽子をかぶっているときだけ付く
      if (d.clip === 'underHat') assert.equal(g.clip, art.hatY === null ? undefined : 'hair', `${g.key} の clip`);
      else assert.equal(g.clip, d.clip, `${g.key} の clip`);
      // 毛束の層（base）は土台の形で、毛先の層（under）は土台の上の輪郭より下で、必ず切り抜く
      assert.equal(Boolean(g.mask), Boolean(d.base || d.under), `${g.key} の切り抜きの形`);
      assert.ok(g.shapes.length > 0, `${g.key} は空の層を出さない`);
      seen++;
    }
  }
  assert.ok(seen > 3000);
});

test('顔の紙にのる髪は、前髪だけ。サイドの髪・結んで前に下ろした髪は、顔の紙のうしろの層に出る', () => {
  for (let kind = 0; kind < BACK_NAMES.length; kind++) {
    for (const front of [0, 3, 22]) {
      const keys = faceArt({ ...presetFace(0), back: kind, front }).groups.map((g) => g.key);
      const head = keys.indexOf('head');
      for (const k of ['hairBehind', 'hairBehindFlow', 'hairShoulder', 'hairOver']) assert.ok(keys.indexOf(k) < head, `うしろ髪 ${kind}（${BACK_NAMES[kind]}）の ${k} が、顔の紙より手前にある`);
      // サイドの髪は、耳にかかる（耳より手前）
      if (keys.includes('hairOver')) assert.ok(keys.indexOf('hairOver') > keys.indexOf('ears'));
    }
  }
  for (const kind of [11, 13, 14, 31]) {
    const b = back(kind, '#333333', '#222222');
    assert.ok(b.shoulder.length > 0 && b.over.length === 0, `${BACK_NAMES[kind]} は、顔のうしろ・服の手前の層に出す`);
    const keys = faceArt({ ...presetFace(0), back: kind }).groups.map((g) => g.key);
    assert.ok(keys.indexOf('hairShoulder') > keys.indexOf('torso') && keys.indexOf('hairShoulder') < keys.indexOf('head'));
  }
});

test('結ぶ髪型は、頭に沿う髪の面を持つ（前髪が無くても、しっぽやおだんごが頭から浮かない）', () => {
  for (const kind of [10, 11, 12, 13, 14, 15, 16, 17, 26, 31, 34]) {
    const b = back(kind, '#333333', '#222222');
    const first = b.behind[0];
    assert.ok(first && first.k === 'p' && first.d.startsWith('M50 16.5'), `${BACK_NAMES[kind]} のいちばん奥は、頭に沿う髪の面`);
  }
});

test('前髪の毛先の紙は、土台の上の輪郭より下で切り抜く（頭の上や横から飛び出さない）', () => {
  const free = LAYERS.find((d) => d.key === 'hairFrontFree');
  assert.equal(free.under, 'hairFront');
  for (let kind = 0; kind < FRONT_NAMES.length; kind++) {
    const art = faceArt({ ...presetFace(0), front: kind });
    const g = art.groups.find((x) => x.key === 'hairFrontFree');
    if (!g) continue;
    const base = art.groups.find((x) => x.key === 'hairFront').shapes.filter((sh) => sh.k === 'p').flatMap((sh) => pathPoints(sh.d, 12)).flat();
    const top = Math.min(...base.map((pt) => pt[1]));
    // 切り抜きの形は、土台のいちばん上より上へは開いていない
    const cut = pathPoints(g.mask.d, 4).flat();
    assert.ok(Math.min(...cut.map((pt) => pt[1])) >= top - 0.01, `前髪 ${kind}（${FRONT_NAMES[kind]}）の毛先の切り抜きが、土台より上に開いている`);
    // こめかみより上では、土台の幅より外へ開いていない
    const xs = base.map((pt) => pt[0]);
    for (const [x, y] of cut) if (y < CAP_Y - 0.01) assert.ok(x >= Math.min(...xs) - 1.01 && x <= Math.max(...xs) + 1.01, `前髪 ${kind} の毛先の切り抜きが、土台の横へ開いている (${x}, ${y})`);
  }
});

test('全部のせの顔で、身につけるものが髪の手前・帽子がいちばん手前に並ぶ', () => {
  const keys = faceArt(faces[faces.length - 1]).groups.map((g) => g.key);
  const at = (k) => keys.indexOf(k);
  for (const k of ['hairBehind', 'neck', 'torso', 'head', 'hairFront', 'hairOver', 'earring', 'glassesR', 'bridge', 'hat']) assert.ok(at(k) >= 0, `${k} が出ている`);
  assert.ok(at('hairBehind') < at('neck') && at('neck') < at('torso') && at('torso') < at('head'));
  // サイドの髪は、耳の手前・顔の紙のうしろ。顔の紙にのる髪は前髪だけ
  assert.ok(at('ears') < at('hairOver') && at('hairOver') < at('head') && at('head') < at('hairFront') && at('hairFront') < at('earring'));
  assert.ok(at('earring') < at('glassesR') && at('glassesR') < at('bridge') && at('bridge') < at('hat'));
  assert.equal(at('hat'), keys.length - 1);
});

test('前髪の毛束は、どれも影のある紙（色だけちがう、しま模様の帯を作らない。小さい表示でも影が残る）', () => {
  for (let front = 2; front < FRONT_NAMES.length; front++) {
    for (const back of [0, 3, 7, 10]) for (const hat of [0, 7]) {
      const art = faceArt({ ...presetFace(0), front, back, hat });
      const hair = art.groups.find((g) => g.key === 'hairFront').shapes.find((s) => s.f).f;
      const locks = art.groups.filter((g) => g.key === 'hairFrontFree' || g.key === 'hairFrontFlow').flatMap((g) => g.shapes.map((s) => ({ ...s, lift: s.lift ?? g.lift ?? 0 })));
      const cast = locks.filter((s) => s.lift >= SMALL_MIN_LIFT);
      // 影の無い紙は、影だけを受け持つ紙がすぐ下にある物（顔まわりの束）と、手前の毛束におおわれて影が見えない物（同じ範囲に、影のある毛束がある）だけ
      const flat = locks.filter((s, i) => s.f && s.f !== hair && s.lift < SMALL_MIN_LIFT && !(locks[i - 1]?.f === s.f && locks[i - 1].lift >= SMALL_MIN_LIFT && locks[i - 1].within) && !(s.within && cast.some((c) => c.within === s.within)));
      assert.equal(flat.length, 0, `${FRONT_NAMES[front]}・うしろ髪 ${back}・帽子 ${hat}: 影の無い毛束 ${flat.length} 枚`);
    }
  }
});

test('おでこの上で重なる毛束の影は、髪の範囲の中だけに描く', () => {
  // ぱっつん・みじかい・オールバック・センターパート
  for (const front of [3, 2, 15, 31]) {
    const shapes = faceArt({ ...presetFace(0), front, back: 0, hat: 0 }).groups.find((g) => g.key === 'hairFrontFree').shapes;
    assert.ok(shapes.some((s) => s.within), FRONT_NAMES[front]);
  }
  const svg = artSvg(faceArt({ ...presetFace(0), front: 3, back: 0, hat: 0 }), { size: 300, id: 'w' });
  const ids = [...svg.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, '切り抜きの名前が重ならない');
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
  assert.equal((svg.match(/<g[ >]/g) ?? []).length, (svg.match(/<\/g>/g) ?? []).length);
});
