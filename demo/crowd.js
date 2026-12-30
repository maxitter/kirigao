// 役割: 配色の場面。集合写真の全員と背景が、選んだ配色にいっせいに着替える。選ぶまでは、見えている間だけ順に替わる。
// 入出力: 先に common.js を読む。const crowd = window.demo.crowd(section, { onWear(name) })
//   section … 中に .palettes（配色のボタンを並べる所）と .crowd（<kirigao-face bounce> を並べる所。1人は .lead）がある枠 / onWear … 配色が替わるたび
//   crowd.lead(code) … まん中の人を、この顔にする / crowd.speak(lang) … 読み上げの名前 / crowd.now … いまの配色の名前
//   調整値は demo.T の dress（順に替わる間隔）・wave（となりの人へ伝わる間）
(() => {
  const K = window.kirigao;
  const { T, calm } = window.demo;
  /** 見せる順と、集合写真の背景・読み上げの名前。順は、となりと似た系統の背景が続かないようにしてある（最後の次は最初） */
  const LOOKS = [
    { name: 'soda', back: '#5FC2BA', en: 'Soda', ja: 'ソーダ' },
    { name: 'milk', back: '#D8D2EC', en: 'Milk', ja: 'ミルク' },
    { name: 'sunset', back: '#F9C58D', en: 'Sunset', ja: '夕焼け' },
    { name: 'riso', back: '#8DB4E2', en: 'Riso print', ja: '版画' },
    { name: 'forest', back: '#8FA876', en: 'Forest', ja: '森' },
    { name: 'indigo', back: '#CFDDEA', en: 'Indigo', ja: '藍' },
    { name: 'neon', back: '#1E1B4B', en: 'Neon', ja: 'ネオン' },
    { name: 'ink', back: '#D9D2C6', en: 'Ink', ja: '墨' },
  ];
  /** 集合写真の人。うしろの5人と前の4人（空の所は、いまの顔が入る .lead） */
  const REAR = ['f2ii00772053333333133933300000029c', 'f2m0ej6100833733331330330000005l75', 'f2kg00c800b33h3333333a3330005001fe', 'f25020f760533533338333331001090l46', 'f2558jb790733033331330330000000ge3'];
  const FRONT = ['f2fe60050023343333133a33000070030f', '', 'f2one0441033323333033033100400040f', 'f21000004053303333133a330000000e05'];
  window.demo.crowd = (section, { onWear }) => {
    const box = section.querySelector('.crowd');
    const row = section.querySelector('.palettes');
    let at = 0;
    let chosen = false;
    let near = false;

    const person = (row, view) => (code) => {
      const p = document.createElement('kirigao-face');
      p.className = code ? row : `${row} lead`;
      for (const [k, v] of Object.entries({ code, view, grain: window.demo.GRAIN, 'no-background': '', bounce: '' })) p.setAttribute(k, v);
      return p;
    };
    const people = [...REAR.map(person('rear', '-6 -16 112 144')), ...FRONT.map(person('front', '-6 -16 112 116'))];
    const dress = (p) => { p.colors = K.paletteColors(p.face, LOOKS[at].name); };

    const buttons = LOOKS.map((look, i) => {
      const p = K.PALETTES[look.name];
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'palette' });
      b.append(...[look.back, p.cloth[1], p.hair[0], p.cloth[3], p.cloth[2]].map((c) => { const s = document.createElement('i'); s.style.background = c; return s; }));
      b.addEventListener('click', () => { chosen = true; clearTimeout(timer); wear(i, true); });
      return b;
    });
    row.append(...buttons);

    let timer = 0;
    let timers = [];
    const wear = (i, pop) => {
      at = i;
      const { back } = LOOKS[i];
      section.style.setProperty('--paper', back);
      section.style.color = K.isLight(back) ? '' : 'var(--cream)';
      buttons.forEach((b, n) => { b.ariaPressed = String(n === i); });
      if (pop) onWear(LOOKS[i].name);
      timers.forEach(clearTimeout);
      // 1人ずつ、少しずつ遅らせて着替える（1コマに描く人を1人にして、軽くもする）
      const from = people.findIndex((p) => p.classList.contains('lead'));
      const mid = people[from].offsetLeft;
      if (!pop) return;
      timers = [...people].sort((a, b) => Math.abs(a.offsetLeft - mid) - Math.abs(b.offsetLeft - mid)).map((p, n) => setTimeout(() => dress(p), calm.matches ? 0 : n * T.wave));
    };
    const next = () => {
      clearTimeout(timer);
      if (!near || chosen || calm.matches || document.hidden) return;
      timer = setTimeout(() => { wear((at + 1) % LOOKS.length, true); next(); }, T.dress);
    };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; next(); }, { rootMargin: '-50% 0px' }).observe(section); // 上の場面と同時に動かないように、画面の真ん中に来たら
    document.addEventListener('visibilitychange', next);
    calm.addEventListener('change', next);

    return {
      get now() { return LOOKS[at].name; },
      lead(code) { const p = people.find((q) => q.classList.contains('lead')); p.face = code; dress(p); },
      speak(lang) { buttons.forEach((b, i) => b.setAttribute('aria-label', LOOKS[i][lang])); },
      // 着替えてから置く（置いてから着替えると、全員を二度描くことになる）
      start() { people.forEach(dress); box.append(...people); wear(0, false); },
    };
  };
})();
