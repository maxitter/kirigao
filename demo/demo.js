// 役割: デモの1枚目の動き（ライブラリは window.kirigao、共通の物は common.js の window.demo）。節ごとに: 顔の壁 → 紙の重なり（layers.js） → 流れてくるパーツ（belt.js） → 配色（crowd.js） → 使い方のコード。
// 顔をつくる所は editor.html。顔は URL の # で渡し合う。
(() => {
  const K = window.kirigao;
  const { T, calm, copy, toHash, fromHash, faceNow, nextBg, bgGap } = window.demo;
  const $ = (q, el = document) => el.querySelector(q);
  const root = document.documentElement;
  /** 公開した場所。空の間は、リンクを出さない */
  const REPO = 'https://github.com/maxitter/kirigao';
  // コード例が読み込む部品の置き場所。貼るだけで動くよう、実際に配っている URL を書く
  const LIB = 'https://cdn.jsdelivr.net/gh/maxitter/kirigao@0.1.0/dist/kirigao.global.js';

  // ---- 言葉 ----
  const TEXT = {
    en: { lead: 'A portrait maker, cut from paper.', make: 'Try making a face', more: 'See more', layersH: 'Layer the paper,\nget a portrait.', layersP: 'Hair, glasses, clothes: all of it paper.\nJust layer the pieces, and it’s done in no time.', partsH: 'Plenty of parts,\nfor any face.', partsP: '238 parts.\nAbout 59 quadrillion combinations.\nYou can absolutely make a face just like yours.', colorsH: 'It’s SVG,\nso color it freely.', colorsP: 'Match the world of your site or app.\nChange it to any color you like.', palettes: 'Palettes', useH: 'Try it on your site.', copy: 'Copy', edit: 'Edit this face' },
    ja: { lead: '切り紙でつくる｜似顔絵メーカー。', make: '顔をつくってみる', more: '続きを見る', layersH: '紙を重ねて、\n似顔絵を｜つくれる。', layersP: '髪も、｜めがねも、｜服も、｜ぜんぶ紙で。\n重ねるだけで、｜あっという間に｜完成。', partsH: '豊富なパーツで、\nどんな顔でも。', partsP: 'パーツの数は｜238種類。\n組み合わせの｜パターンは｜約5.9京種類。\nあなたそっくりの｜顔が｜絶対に｜つくれる。', colorsH: 'SVGだから、\n配色も自由。', colorsP: 'サイトや｜アプリの｜世界観に｜合わせて\nどんな色にも｜変更できます。', palettes: '配色', useH: '自分の｜サイトで｜使ってみる。', copy: 'コピー', edit: 'この顔をつくり直す' },
  };
  let lang = window.demo.lang.get();
  const t = (k) => TEXT[lang][k];

  // ---- 顔の壁（動きは <kirigao-face> の look・blink・bounce。同じ人が並ばないように選ぶのは randomFaces） ----
  const wall = $('#wall');
  const grid = $('#grid');
  let cells = [];
  let cols = 0;
  const seat = (cell, face) => {
    // 背景は、前の人とも、となりの人とも似ない色にする。壁に少ない色から使う（同じ色に片寄らない）
    const at = cells.indexOf(cell);
    const before = cell.look === face ? null : cell.look.bg;
    const near = [at % cols ? at - 1 : -1, (at + 1) % cols ? at + 1 : -1, at - cols, at + cols].map((i) => cells[i]?.look?.bg).filter((v) => v !== undefined);
    face.bg = nextBg(before, { ok: (i) => near.every((n) => bgGap(n, i) >= 12), rank: (i) => cells.filter((c) => c !== cell && c.look.bg === i).length + Math.random() });
    cell.look = face;
    cell.style.setProperty('--bg', K.BGS[face.bg]);
    cell.href = `editor.html${toHash({ code: K.toCode(face) })}`;
    cell.firstChild.face = face;
  };
  const build = () => {
    const n = +getComputedStyle(root).getPropertyValue('--cols');
    const rows = Math.ceil(wall.clientHeight / (innerWidth / n));
    if (n === cols && cells.length === n * rows) return;
    cols = n;
    cells = K.randomFaces(n * rows).map((look) => {
      const cell = Object.assign(document.createElement('a'), { className: 'cell' });
      cell.setAttribute('aria-label', t('edit'));
      const face = document.createElement('kirigao-face');
      for (const name of ['look', 'blink', 'bounce']) face.setAttribute(name, '');
      cell.append(face);
      cell.look = look;
      return cell;
    });
    cells.forEach((cell) => seat(cell, cell.look));
    grid.replaceChildren(...cells);
  };
  /** 見出しの紙に隠れるます目は、押せない物・替えない物にする */
  let shown = [];
  const place = () => {
    const title = $('.title').getBoundingClientRect();
    const wide = wall.getBoundingClientRect();
    shown = cells.filter((cell) => {
      const r = cell.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      const hidden = x > title.left && x < title.right && y + r.height * 0.4 < title.bottom && y - r.height * 0.4 > title.top;
      cell.tabIndex = hidden ? -1 : 0;
      cell.ariaHidden = hidden ? 'true' : null;
      return !hidden && r.top < wide.bottom;
    });
  };
  let inView = true;
  let swapping = 0;
  /** いま押そうとしている（カーソルが乗っている・選んでいる）顔は替えない */
  const swapOne = () => {
    const free = shown.filter((c) => !c.matches(':hover,:focus-visible'));
    if (free.length) seat(free[Math.floor(Math.random() * free.length)], K.randomFaces(1, { avoid: cells.map((c) => c.look) })[0]);
    swapLoop();
  };
  /** 1枚目が見えている間だけ、次を待つ */
  const swapLoop = (wait = T.every) => {
    clearTimeout(swapping);
    if (inView && !document.hidden && !calm.matches) swapping = setTimeout(swapOne, wait);
  };

  // ---- いまの顔（配色の場面・コードに使う。エディタから戻ると、つくった顔になる） ----
  let { code: current, colors } = faceNow();
  // 「顔をつくってみる」は、つくった顔（# の顔）があればその続きから。無ければ # を付けない（エディタが、毎回ちがう顔から始める）
  const link = () => {
    const mine = fromHash();
    for (const a of [$('#make'), $('#float')]) a.href = `editor.html${mine ? toHash(mine) : ''}`;
    icon();
  };
  /** 浮くボタンの顔: つくった顔があればその顔。無ければ、ランダムな顔 */
  const icon = () => Object.assign($('#float kirigao-face'), fromHash() ?? { colors: {}, code: K.toCode(K.randomFace()) });
  // 「顔をつくってみる」は、いつも画面の中に置く: 見出しのボタンが画面の外へ出ている間は、右下に浮かせる（出るたびに、ちがう顔）
  new IntersectionObserver((seen) => {
    const on = !seen.at(-1).isIntersecting;
    if (on && !$('#float').classList.contains('on')) icon();
    $('#float').classList.toggle('on', on);
  }).observe($('#make'));
  addEventListener('hashchange', () => { ({ code: current, colors } = faceNow()); link(); crowd.lead(current); writeSnippet(); });

  // ---- 配色（crowd.js）。まん中の人は、いまの顔 ----
  const crowd = window.demo.crowd($('#colors'), { onWear: () => writeSnippet() });

  // ---- 使い方のコード ----
  const TABS = {
    HTML: () => `<script src="${LIB}"></script>\n\n<kirigao-face id="me" look blink bounce\n  code="${current}"${Object.keys(colors).length ? `\n  colors='${JSON.stringify(colors)}'` : ''}></kirigao-face>\n\n<kirigao-editor for="me" lang="${lang}"></kirigao-editor>`,
    JavaScript: () => `<script src="${LIB}"></script>\n\n<div id="face"></div>\n<script>\n  const { faceSvg, paletteColors, randomFace } = kirigao;\n  const face = randomFace();\n  document.getElementById('face').innerHTML =\n    faceSvg(face, { colors: paletteColors(face, '${crowd.now}') });\n</script>`,
    // npm install が要るので、公開するまで出さない
    ...(REPO && { 'Node.js': () => `import { writeFileSync } from 'node:fs';\nimport { faceSvg } from 'kirigao';\n\nwriteFileSync('face.svg', faceSvg('${current}'${Object.keys(colors).length ? `, { colors: ${JSON.stringify(colors)} }` : ''}));` }),
  };
  let tab = 'HTML';
  const tabs = $('#tabs');
  for (const name of Object.keys(TABS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.textContent = name;
    b.addEventListener('click', () => { tab = name; writeSnippet(); });
    b.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const all = [...tabs.children];
      const to = all[(all.indexOf(b) + step + all.length) % all.length];
      to.click();
      to.focus();
    });
    tabs.append(b);
  }
  const writeSnippet = () => {
    for (const b of tabs.children) { b.ariaSelected = String(b.textContent === tab); b.tabIndex = b.textContent === tab ? 0 : -1; }
    $('#snippet').textContent = TABS[tab]();
  };
  $('#copySnippet').addEventListener('click', () => copy($('#snippet').textContent, $('#copySnippet .ico')));
  if (REPO) { $('#repo').href = REPO; $('#repo').hidden = false; }

  // ---- 言葉の切り替え ----
  const speak = (next) => {
    lang = next;
    root.lang = lang;
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t).replaceAll('｜', '\u200b'); });
    document.querySelectorAll('[data-lang]').forEach((b) => { b.ariaPressed = String(b.dataset.lang === lang); });
    cells.forEach((c) => c.setAttribute('aria-label', t('edit')));
    crowd.speak(lang);
    $('.palettes').setAttribute('aria-label', t('palettes'));
    $('.more').setAttribute('aria-label', t('more'));
    writeSnippet();
  };
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { window.demo.lang.set(b.dataset.lang); speak(b.dataset.lang); }));

  // ---- 端の色: 画面の上の端・下の端を、そこにある節と同じ色にする（時刻の裏・OS のバーの裏まで、節の色が続いて見える） ----
  // 下は html の地の色（--floor）。上は theme-color と、上に固定した面（#edge）
  const bands = [wall, ...document.querySelectorAll('.sheet')];
  const [high, low] = [new Set(), new Set()];
  const paper = (band) => getComputedStyle(band).getPropertyValue(band === wall ? '--red' : '--paper').trim();
  let ceiling = '';
  const edges = () => {
    // 幕（ロゴだけの画面）が出ている間は、端も幕の色のまま
    if (!root.classList.contains('ready')) return;
    const [top, bottom] = [high, low].map((set) => bands.findLast((b) => set.has(b)));
    if (bottom) root.style.setProperty('--floor', paper(bottom));
    if (!top || paper(top) === ceiling) return;
    ceiling = paper(top);
    $('meta[name=theme-color]').content = ceiling;
    // iOS 26 の Safari は、固定した面の色だけを替えても塗り直さない。要素ごと入れ替える
    const next = $('#edge').cloneNode();
    next.style.background = ceiling;
    $('#edge').replaceWith(next);
  };
  for (const [set, rootMargin] of [[high, '0px 0px -99% 0px'], [low, '-99% 0px 0px 0px']]) {
    const seen = new IntersectionObserver((list) => { for (const e of list) set[e.isIntersecting ? 'add' : 'delete'](e.target); edges(); }, { rootMargin });
    bands.forEach((b) => seen.observe(b));
  }
  // 配色の場面は、着替えるたびに地の色が替わる
  new MutationObserver(edges).observe($('#colors'), { attributes: true, attributeFilter: ['style'] });

  // ---- はじめる ----
  const t0 = performance.now();
  speak(lang);
  link();
  crowd.lead(current);
  crowd.start();
  window.demo.layers($('#layers'), $('#stage'), 'f2o2000020133033331330330005000g44');
  window.demo.belt($('#parts'), 'f2o2000020133033331330330005000g44');
  build();
  addEventListener('resize', () => { build(); place(); });
  // URL の # は顔の受け渡しに使うので、書きかえずに送る
  $('.more').addEventListener('click', (e) => { e.preventDefault(); $('#layers').scrollIntoView(); });
  const open = () => {
    if (root.classList.contains('ready')) return;
    place();
    root.classList.add('ready');
    edges();
    if (!calm.matches) shown.forEach((c) => c.animate([{ transform: 'scale(.6) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: 60 + (c.offsetLeft + c.offsetTop) * 0.28, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' }));
    swapLoop(2200);
    new IntersectionObserver(([e]) => { if (inView !== e.isIntersecting) { inView = e.isIntersecting; root.classList.toggle('below', !inView); swapLoop(); } }).observe(wall);
    document.addEventListener('visibilitychange', () => swapLoop());
    calm.addEventListener('change', () => swapLoop());
  };
  Promise.race([Promise.all([document.fonts.ready, Object.assign(new Image(), { src: window.demo.GRAIN }).decode().catch(() => {})]).then(() => new Promise((ok) => setTimeout(ok, Math.max(0, 400 - (performance.now() - t0))))), new Promise((ok) => setTimeout(ok, 3000))]).then(open);
  if (new URLSearchParams(location.search).has('debug')) document.head.append(Object.assign(document.createElement('script'), { src: 'tune/tune.js' }));
})();
