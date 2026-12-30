// 役割: 「豊富なパーツで、どんな顔でも」の場面。皿にのったパーツが回転寿司のように流れてきて、似顔絵にふれると、ぴょんと跳ねて絵の中へ入り、顔が替わる。見えている間、終わりなく続く（並びは毎回ちがう）。
//   流れる物は、次になる顔から、そのパーツの紙だけを抜き出した物。皿の上の絵と、替わった後の顔は、必ず同じになる
// 入出力: 先に common.js を読む。window.demo.belt(section, first)
//   section … 中に .belt（帯を敷く所）と、その中に .bust（<kirigao-face> を置く台紙）がある枠 / first … はじめの顔
//   調整値は demo.T の feed（1つ飛び込む間隔）・fly（飛んでいる時間）・hop（跳ねる高さ）。「視差効果を減らす」では、流さずに並べて見せる
// 動きの約束（壊さないこと）: 時計は pos の1つだけ。皿も、飛んでいる物も、毎コマ pos と経過時間から場所を決める。
//   皿は、左の画面の外から出て、同じ速さで右へ進み、右の画面の外で消える。途中で戻らない・とばない・のせ替えない。空の皿は、空のまま似顔絵のうしろを通って右へ抜ける
//   場所は、止めたままのアニメーションの時刻（currentTime）で渡す。style.transform を毎コマ書くと、ページぜんたいの重なりを計算し直して重い
//   処理が固まった間は、時間が止まっていたことにする（遅れを取りもどそうとして、とばない）
(() => {
  const K = window.kirigao;
  const { T, GRAIN, calm, nextBg } = window.demo;
  /** 顔の写す範囲（.bust と同じたてよこ比） */
  const VIEW = { x: -6, y: -16, w: 112, h: 116 };
  /** 皿の色（切り紙の色紙）。のせる物と見分けられる色を選ぶ */
  const PLATES = ['#FBEFD9', '#E2AE3C', '#C9452F', '#5FC2BA', '#8DB4E2', '#E3A7A0', '#8FA876'];
  /**
   * 流れてくる物。keys … 替わるパーツ（1つ目が主役。0 は「なし」なので選ばない）/ off … 主役が見えるように外す物 / has … 抜き出す紙の層（首に貼るひげは、顔のうしろの板が見えるので のせない）
   *   size … 皿の幅に対する大きさ / color … のせる物の色（皿の色を決める）/ whole … 台紙の下へ切れる所まで見せる（服。絵に入る間に、台紙のふちまで切れる）
   *   skin … 目や口だけでは、濃い地の上で見えなくなるので、肌の色の丸い紙にのせて運ぶ（紙は、顔に付くまでに透けて消える）
   */
  // 輪郭・肌の色・耳は流さない。頭まるごとが皿にのって、パーツに見えない
  const KINDS = {
    hair: { keys: ['front', 'back', 'hairColor'], off: ['hat'], has: /^hair/, size: 0.8, color: (f) => K.HAIRS[f.hairColor] },
    eye: { keys: ['eye', 'brow'], off: ['glasses'], has: /^(eye|brow)/, size: 0.82, skin: true, color: (f) => K.SKINS[f.skin] },
    glasses: { keys: ['glasses', 'glassesColor'], off: [], has: /^(glasses|lens|bridge)/, size: 0.74, color: (f) => K.FRAMES[f.glassesColor] },
    wear: { keys: ['wear', 'wearColor'], off: [], has: /^(wear|torso)/, size: 0.84, whole: true, color: (f) => K.CLOTH[f.wearColor] },
    hat: { keys: ['hat', 'hatColor'], off: [], has: /^hat/, size: 0.74, color: (f) => K.CLOTH[f.hatColor] },
    mouth: { keys: ['mouth'], off: ['beard'], has: /^mouth/, size: 0.56, skin: true, color: (f) => K.SKINS[f.skin] },
    nose: { keys: ['nose'], off: [], has: /^nose/, size: 0.4, skin: true, color: (f) => K.SKINS[f.skin] },
    beard: { keys: ['beard'], off: [], has: /^beard(?!Neck)/, size: 0.56, color: (f) => K.HAIRS[f.hairColor] },
    bg: { keys: ['bg'], off: [], size: 0.6, color: (f) => K.BGS[f.bg] },
  };
  /** 流さないうしろ髪。うなじ・肩だけに見える髪は、顔から離すと、ちぎれた紙に見える */
  const LOOSE = [1, 11, 13, 14, 17, 29, 31];
  /** ひと回り分の山札。切って、上から順に流す（同じ種類が続かない） */
  const DECK = ['hair', 'hair', 'hair', 'eye', 'eye', 'glasses', 'glasses', 'wear', 'wear', 'hat', 'mouth', 'mouth', 'nose', 'beard', 'bg', 'bg'];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const div = (className) => Object.assign(document.createElement('div'), { className });

  window.demo.belt = (section, first) => {
    const box = section.querySelector('.belt');
    const lane = section.querySelector('.lane');
    const track = lane.appendChild(div('track'));
    const bust = section.querySelector('.bust');
    const air = box.appendChild(div('air'));
    /** 紙の広がりを測る所（画面には出ない） */
    const ruler = box.appendChild(div('ruler'));
    const person = document.createElement('kirigao-face');
    for (const [k, v] of Object.entries({ view: Object.values(VIEW).join(' '), grain: GRAIN, 'no-background': '', bounce: '', blink: '' })) person.setAttribute(k, v);
    bust.append(person);
    /** 顔を替える。背景の色紙は台紙に貼る（飛んできた色紙が、人のうしろへ入れるように） */
    const wear = (face) => { person.face = face; bust.style.backgroundColor = K.BGS[face.bg]; };
    bust.style.backgroundImage = `url(${GRAIN})`;

    // ---- 次に流す物 ----
    let deck = [];
    let lastKind = '';
    let lastPlate = '';
    /** 皿の色。となりと同じ色を続けない */
    const plateOf = (ok) => { const fit = PLATES.filter(ok); return (lastPlate = any(fit.filter((p) => p !== lastPlate).length ? fit.filter((p) => p !== lastPlate) : fit) ?? PLATES[1]); };
    const draw = () => {
      if (!deck.length) deck = [...DECK].sort(() => Math.random() - 0.5);
      const at = Math.max(0, deck.findIndex((kind) => kind !== lastKind));
      return (lastKind = deck.splice(at, 1)[0]);
    };
    let serial = 0;
    /** 紙の形（質感の画像・切り抜きは数えない） */
    const shapesOf = (g) => [...g.querySelectorAll('path,circle,ellipse,rect')].filter((s) => !s.closest('clipPath,mask,defs'));
    const toSvg = (svg, s) => svg.getScreenCTM().inverse().multiply(s.getScreenCTM());
    const matrixOf = (svg, s) => { const m = toSvg(svg, s); return `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((n) => n.toFixed(4)).join(' ')})`; };
    /** 紙の広がり（顔の座標） */
    const spread = (svg, groups) => {
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const s of groups.flatMap(shapesOf)) {
        const b = s.getBBox();
        const m = toSvg(svg, s);
        for (const [x, y] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
          const [u, v] = [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
          [x0, y0, x1, y1] = [Math.min(x0, u), Math.min(y0, v), Math.max(x1, u), Math.max(y1, v)];
        }
      }
      return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
    };
    /** 顔から、has の層の紙だけを抜き出した SVG と、その広がり（顔の座標） */
    const cut = (face, has, whole) => {
      ruler.innerHTML = K.faceSvg(face, { size: 480, fluid: true, layers: true, background: false, grain: GRAIN, view: Object.values(VIEW).join(' '), id: `belt${serial++}-` });
      const svg = ruler.firstChild;
      const under = [...svg.children].filter((g) => /^(head|neck|torso|wear)$/.test(g.dataset.layer));
      const tails = [...svg.children].filter((g) => /^hairBehind/.test(g.dataset.layer));
      // うしろ髪は、顔・首・服にかくれる所をくり抜く（顔に付けば同じ絵。皿の上では、板でなく かつらに見える）
      if (tails.length && has.test('hairBehind')) {
        const id = `hole${serial}`;
        const holes = under.flatMap((g) => shapesOf(g).filter((s) => !s.hasAttribute('fill-opacity')).map((s) => { const c = s.cloneNode(); c.setAttribute('fill', '#000'); c.setAttribute('stroke', '#000'); c.setAttribute('transform', matrixOf(svg, s)); return c.outerHTML; })).join('');
        svg.insertAdjacentHTML('afterbegin', `<mask id="${id}" maskUnits="userSpaceOnUse" x="-50" y="-50" width="200" height="200"><path fill="#fff" d="M-50-50H150V150H-50Z"/>${holes}</mask>`);
        for (const g of tails) { const w = document.createElementNS(svg.namespaceURI, 'g'); w.dataset.layer = g.dataset.layer; w.setAttribute('mask', `url(#${id})`); g.replaceWith(w); w.append(g); }
      }
      for (const g of [...svg.children]) if (g.dataset.layer && !has.test(g.dataset.layer)) g.remove();
      const papers = [...svg.children].filter((g) => g.dataset.layer);
      if (!papers.length) return null;
      const b = spread(svg, papers.filter((g) => !/Flow$/.test(g.dataset.layer)));
      // 影の分だけ広く取り、写す範囲の外（すその下）は切る
      const [x0, y0] = [Math.max(VIEW.x, b.x - 2), Math.max(VIEW.y, b.y - 2)];
      const [x1, y1] = [Math.min(VIEW.x + VIEW.w, b.x + b.width + 2), Math.min(whole ? Infinity : VIEW.y + VIEW.h, b.y + b.height + 3)];
      const area = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      svg.setAttribute('viewBox', `${area.x} ${area.y} ${area.w} ${area.h}`);
      // 台紙のふちで切れる辺（長い髪の先など）は、皿の上でも同じ所で切る。ほかの辺は、影が出てよい
      const edges = [y0 === VIEW.y, x1 === VIEW.x + VIEW.w, y1 >= VIEW.y + VIEW.h, x0 === VIEW.x].map((edge) => (edge ? '0%' : '-20%'));
      svg.style.clipPath = `inset(${edges.join(' ')})`;
      /** 台紙の下へはみ出す分（高さに対する %）。顔に付く時には、ここまで切る */
      const spill = Math.max(0, (y1 - VIEW.y - VIEW.h) / area.h) * 100;
      const hem = spill && [0, spill].map((n) => `inset(${edges[0]} ${edges[1]} ${n}% ${edges[3]})`);
      return { svg, area, hem };
    };
    /** 顔から、kind の物を抜き出す。無ければ null */
    const pieceOf = (kind, face) => {
      const { has, size, whole } = KINDS[kind];
      if (kind !== 'bg') { const got = cut(face, has, whole); return got && { ...got, size }; }
      const sheet = div('sheetlet');
      sheet.style.backgroundImage = `url(${GRAIN})`;
      sheet.style.backgroundColor = K.BGS[face.bg];
      return { svg: sheet, area: { ...VIEW }, size };
    };
    /** いちばん後ろの皿まで取り込んだ時の顔 */
    let planned = K.toFace(first);
    /** 最近出た背景 */
    const papers = [planned.bg];
    const night = `#${getComputedStyle(section).backgroundColor.match(/\d+/g).slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('')}`;
    /** 背景と髪が見分けられるか */
    const clear = (bg, hair) => far(K.BGS[bg], K.HAIRS[hair]) > 70;
    wear(planned);
    /** 次の皿にのせる物。いまの並びの続きで、本当に見た目が替わる物だけ */
    const plan = () => {
      for (;;) {
        const kind = draw();
        const { keys, off, color, skin } = KINDS[kind];
        for (let i = 0; i < 12; i++) {
          const other = K.randomFace();
          if (kind === 'bg') other.bg = nextBg(planned.bg, { recent: papers.slice(-2), ok: (n) => clear(n, planned.hairColor) && far(K.BGS[n], night) > 50 });
          const want = { ...planned, ...Object.fromEntries(off.map((k) => [k, 0])), ...Object.fromEntries(keys.map((k) => [k, other[k]])) };
          if (['glasses', 'hat', 'beard'].includes(kind) && !want[kind]) want[kind] = 1 + Math.floor(Math.random() * (K.countOf(kind) - 1));
          const face = K.wornFace(want);
          // 一緒に描けない組は、別の物に替わる。流れてきた物が、そのまま顔に付く時だけ使う
          if (keys.some((k) => face[k] !== want[k]) || !want[keys[0]] && kind !== 'bg') continue;
          if (face[keys[0]] === planned[keys[0]] || (kind === 'hair' && (LOOSE.includes(face.back) || !clear(face.bg, face.hairColor)))) continue;
          const got = pieceOf(kind, face);
          if (!got) continue;
          planned = face;
          if (kind === 'bg') papers.push(face.bg);
          return { kind, face, ...got, base: skin && color(face), plate: plateOf((p) => far(p, color(face)) > 110) };
        }
      }
    };

    // ---- 並べる ----
    /** 流れている皿（左から来る順の逆＝先頭がいちばん右）。k … 何番目に飛び込むか / part … のっている物（空の皿は null） */
    const items = [];
    let nextK = 0;
    /** ただ1つの時計。pos が k になった時、k 番目の皿が似顔絵にふれる */
    let pos = -0.45;
    /** 画面の寸法: 帯の高さ（y）・皿が似顔絵にふれる所（touch）・皿の間（step）・台紙（card）・顔の1目盛り（unit） */
    let g = null;
    const measure = () => {
      const a = box.getBoundingClientRect();
      const [b, l] = [bust, lane].map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; });
      const dish = l.h / 1.3;
      g = { width: a.width, dish, step: dish * 1.2, card: b, y: l.y + l.h / 2, touch: b.x - dish / 2, unit: b.w / VIEW.w };
    };
    /** 皿が動く範囲（似顔絵にふれる所から数えて、皿いくつ分か）。両はしとも画面の外で、並んで待っている皿も入る広さ */
    let lane0 = 0;
    let lane1 = 0;
    const stretch = () => {
      lane0 = Math.min((-4 * g.dish - g.touch) / g.step, pos - nextK);
      lane1 = (g.width + 4 * g.dish - g.touch) / g.step;
    };
    const xOf = (k) => g.touch + (pos - k) * g.step;
    const at = (x, y, s) => `translate3d(${x}px,${y}px,0) scale(${s})`;
    /** 止めたままのアニメーション。0〜1 の進みを渡すと、その場所になる */
    const reel = (el, frames) => {
      const run = el.animate(frames, { duration: 1000, fill: 'both' });
      run.pause();
      return (u) => { run.currentTime = u * 1000; };
    };
    /** 物の大きさ。顔に付く時の大きさで描いておき、皿の上では縮める（飛んでいる間も、ぼけない） */
    const fit = (item) => {
      const { area, size, part, disc } = item;
      const room = g.dish * (disc ? 0.8 : 1);
      // 四すみが、皿（肌の色の紙）のふちから出ない大きさまで
      const s = Math.min((room * size) / area.w, (room * 0.94) / Math.hypot(area.w, area.h));
      const draw = Math.max(s, g.unit);
      item.rest = s / draw;
      item.land = g.unit / draw;
      Object.assign(part.style, { width: `${area.w * draw}px`, height: `${area.h * draw}px`, margin: `${(-area.h * draw) / 2}px 0 0 ${(-area.w * draw) / 2}px`, transform: `scale(${item.rest})` });
      if (disc) Object.assign(disc.style, { width: `${room / item.rest}px`, height: `${room / item.rest}px`, margin: `${-room / item.rest / 2}px` });
    };
    const place = () => { for (const item of items) item.slide((pos - item.k - lane0) / (lane1 - lane0)); };
    /** 皿の通り道（画面の寸法が変わったら作り直す） */
    const rail = (item) => {
      for (const old of item.el.getAnimations()) old.cancel();
      item.slide = reel(item.el, [lane0, lane1].map((d) => ({ transform: at(g.touch + d * g.step, 0, 1) })));
    };
    const lay = (k, plate) => {
      const item = { k, el: div('dish'), part: null };
      item.el.style.setProperty('--c', plate);
      track.append(item.el);
      rail(item);
      items.push(item);
      return item;
    };
    /** 次にのせる物（切り抜く処理が、動きの大事な所と重ならないように、先に1つ用意しておく） */
    let ready = null;
    const serve = () => {
      const next = ready ?? plan();
      ready = null;
      const item = Object.assign(lay(nextK++, next.plate), next);
      item.part = div('part');
      if (item.base) { item.disc = item.part.appendChild(div('disc')); item.disc.style.backgroundColor = item.base; }
      item.part.append(item.svg);
      item.el.append(item.part);
      fit(item);
    };
    /** 左の画面の外まで、皿で埋める */
    const fill = () => { while (xOf(nextK) > -g.dish * 2) serve(); };

    // ---- 飛び込む ----
    /** 飛んでいる物。t … 飛び始めてからの時間 */
    let fly = null;
    /** 着いてからの時間 */
    let rest = 1e9;
    const hop = (item) => {
      const { part, area, kind } = item;
      // 背景の色紙は、台紙の中（人のうしろ）を飛ぶ。ほかは、いちばん手前を飛ぶ
      const [ox, oy] = kind === 'bg' ? [g.card.x, g.card.y] : [0, 0];
      const from = [xOf(item.k) - ox, g.y - oy];
      const to = [g.card.x - ox + (area.x + area.w / 2 - VIEW.x) * g.unit, g.card.y - oy + (area.y + area.h / 2 - VIEW.y) * g.unit];
      const up = [from[0] + (to[0] - from[0]) * 0.16, Math.min(from[1], to[1] + g.dish * 0.4) - g.dish * T.hop];
      const { rest: small, land, disc, svg, hem } = item;
      const mid = small + (Math.max(small, land) - small) * 0.5;
      const mix = (a, b, e) => a + (b - a) * e;
      /** 跳ねて（だんだん遅く）、てっぺんから絵の中へ（だんだん速く） */
      const path = [];
      /** 肌の色の紙は、絵の中へ入る間に透けて消える */
      const fade = [];
      for (let i = 0; i <= STEPS; i++) {
        const u = i / STEPS;
        const rise = u < RISE;
        const e = rise ? 1 - (1 - u / RISE) ** 2.2 : ((u - RISE) / (1 - RISE)) ** 2;
        const [a, b, s0, s1] = rise ? [from, up, small, mid] : [up, to, mid, land];
        path.push({ transform: at(mix(a[0], b[0], e), mix(a[1], b[1], e), mix(s0, s1, e)) });
        fade.push({ opacity: Math.min(1, Math.max(0, 1 - (u - RISE) / 0.35)) });
      }
      item.part = null;
      if (kind === 'bg') bust.insertBefore(part, person); else air.append(part);
      fly = { part, face: item.face, t: 0, moves: [reel(part, path), ...(disc ? [reel(disc, fade)] : []), ...(hem ? [reel(svg, [{ clipPath: hem[0] }, { clipPath: hem[0], offset: RISE }, { clipPath: hem[1] }])] : [])] };
      soar(0);
    };
    /** 跳ね上がりが終わる所（0〜1）と、通り道を刻む細かさ */
    const RISE = 0.45;
    const STEPS = 40;
    const soar = (dt) => {
      fly.t += dt;
      const u = Math.min(1, fly.t / T.fly);
      for (const move of fly.moves) move(u);
      if (u === 1) arrive();
    };
    const arrive = () => { wear(fly.face); fly.part.remove(); fly = null; rest = 0; };

    // ---- くり返し ----
    /** 1コマで進める時間の上限（ミリ秒）。これより空いた時は、止まっていたことにする */
    const LONGEST = 34;
    /** 着地の弾みが収まるまで（ミリ秒） */
    const SETTLE = 800;
    let near = false;
    let frame = 0;
    let last = 0;
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(LONGEST, Math.max(0, now - last));
      last = now;
      pos += dt / T.feed;
      rest += dt;
      if (fly) soar(dt);
      const due = items.find((item) => item.part);
      if (!fly && due && pos >= due.k) hop(due);
      while (xOf(items[0].k) - g.dish * 0.6 > g.width) items.shift().el.remove();
      fill();
      place();
      if (!ready && !fly && rest > SETTLE) ready = plan();
    };
    const wake = () => {
      cancelAnimationFrame(frame);
      if (calm.matches && fly) arrive();
      if (!near || document.hidden || calm.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    /** 置き直す（はじめ・画面の大きさが変わった時） */
    const settle = () => {
      if (fly) arrive();
      measure();
      stretch();
      for (const item of items) { rail(item); if (item.part) fit(item); }
      fill();
      place();
    };
    measure();
    stretch();
    // はじめは、似顔絵の先（右）に、空の皿を並べておく
    for (let k = -Math.ceil((g.width - g.touch) / g.step) - 1; k < 0; k++) lay(k, plateOf(() => true));
    settle();
    let was = JSON.stringify(g);
    addEventListener('resize', () => {
      measure();
      // スマホの URL の欄が出入りしただけなら、何もしない
      if (JSON.stringify(g) === was) return;
      was = JSON.stringify(g);
      settle();
    });
    new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }, { threshold: 0.2 }).observe(section);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
  };
})();
