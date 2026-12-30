// 役割: 「紙を重ねて、似顔絵をつくれる」の場面。1つの顔を紙ごとに分けて、奥から手前へ立体に並べる。見えている間、ひとりでに次をくり返す。
//   紙が浮いて横へ振れる → その間に3か所だけ、1つずつ別の紙へ弾んで替わる（髪 → 顔つき → 服・背景・めがね・肌のどれか1つ） → 正面へ向き直り、奥から順にたたきつけられて、別の人に決まる → 少し見せて、反対側へ振れる
// 入出力: 先に common.js を読む。window.demo.layers(section, stage, first)
//   section … 場面の枠 / stage … 紙を置く所 / first … はじめの顔の符号。2人目からは、前の人の3か所を替えて作る（一度に全部替えると、目が追いつかない）
//   調整値は demo.T の spread・yaw・pitch・shrink・swing・hold・lift・slam・punch（common.js）。「視差効果を減らす」では、開いた形で止める
(() => {
  const K = window.kirigao;
  const { T, GRAIN, calm, bounce, spring, nextBg } = window.demo;
  /** 奥から手前の順。at: 開いたときの奥行き（紙何枚ぶん手前か）。レンズの色は目の奥、王冠の奥のふちは髪の奥にあるが、開くとめがね・王冠と一緒に動く */
  const SHEETS = [
    { at: 10, has: /^hatBehind$/ },
    { at: 1, has: /^(hairBehind|hairTail)/ },
    { at: 2, has: /^(wear|neck|beardNeck|torso)/ },
    { at: 3, has: /^(hairShoulder|ears|hairOver)$/ },
    { at: 4, has: /^(head|hairShaved|cheek|mole)$/ },
    { at: 5, has: /^beard(?!Neck)/ },
    { at: 6, has: /^(mouth|nose)$/ },
    { at: 9, has: /^lens/ },
    { at: 7, has: /^(eye|brow)/ },
    { at: 8, has: /^hairF/ },
    { at: 9, has: /^(earring|glasses|bridge)/ },
    { at: 10, has: /^hat$/ },
  ];
  /** 振れるたびに替える所。髪と顔つきは毎回、3つ目は順番に1つだけ */
  const HAIR = ['front', 'back', 'hairColor', 'hat', 'hatColor'];
  const LOOKS = ['eye', 'eyeY', 'eyeGap', 'eyeSize', 'eyeTilt', 'brow', 'browY', 'browTilt', 'nose', 'noseY', 'noseSize', 'mouth', 'mouthY', 'mouthSize', 'beard', 'cheek', 'mole', 'line'];
  const THIRDS = [['wear', 'wearColor'], ['bg'], ['glasses', 'glassesColor'], ['skin', 'shape', 'ear']];
  const VIEW = '-6 -16 112 116';
  /** 見る人までの遠さ（px）。近いほど遠近が強い */
  const DISTANCE = 1800;
  /** 浮いて構える時間・紙が1枚ずつ遅れて落ちる間・開く時間（ミリ秒） */
  const [RAISE, NEXT, UNFOLD] = [170, 16, 800];
  /** 紙が替わる間が、振れている時間に占める割合（始まり・終わり） */
  const [FROM, TO] = [0.12, 0.86];
  /** 決まった瞬間に、うしろから飛び出す切り紙の色 */
  const SCRAPS = ['#FFF6E3', '#C9503A', '#22304E', '#FFF6E3', '#5E9C94'];
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  window.demo.layers = (section, stage, first) => {
    const stack = document.createElement('div');
    stack.className = 'stack';
    const back = Object.assign(document.createElement('div'), { className: 'ply back' });
    const plies = SHEETS.map((s) => {
      const el = Object.assign(document.createElement('div'), { className: 'ply' });
      const paper = Object.assign(document.createElement('div'), { className: 'paper' });
      el.append(paper);
      return { ...s, el, paper, html: '' };
    });
    /** 落ちる順番（うしろ髪が 0）。同じ奥行きの紙（王冠の前と奥・めがねとレンズ）は、手前の紙と一緒に落とす */
    const order = plies.map((p) => plies.findLastIndex((q) => q.at === p.at) - 1);
    /** いちばん後に落ちる紙の番号 */
    const finalPly = Math.max(...order);
    back.style.backgroundImage = `url(${GRAIN})`;
    const scraps = Array.from({ length: 18 }, (_, i) => {
      const el = Object.assign(document.createElement('i'), { className: 'scrap' });
      el.style.background = SCRAPS[i % SCRAPS.length];
      return el;
    });
    stack.append(...scraps, back, ...plies.map((p) => p.el));
    stage.append(stack);

    let face = K.fromCode(first);
    const draw = (pop) => {
      const box = document.createElement('div');
      box.innerHTML = K.faceSvg(face, { size: 480, fluid: true, layers: true, background: false, grain: GRAIN, view: VIEW, id: 'ply-' });
      const svg = box.firstChild;
      const defs = svg.querySelector('defs')?.outerHTML ?? '';
      const layers = [...svg.children].filter((g) => g.dataset.layer);
      back.style.backgroundColor = K.BGS[face.bg];
      for (const p of plies) {
        const html = layers.filter((g) => p.has.test(g.dataset.layer)).map((g) => g.outerHTML).join('');
        if (html === p.html) continue;
        p.html = html;
        // 切り抜きの名前は、紙ごとに分ける（同じ名前が重なると、よその紙の切り抜きを拾う）
        const own = `ply${plies.indexOf(p)}-`;
        p.paper.innerHTML = html ? `<svg viewBox="${VIEW}" aria-hidden="true">${(defs + html).replaceAll('ply-', own)}</svg>` : '';
        if (pop && html) bounce(p.paper);
      }
    };

    // ---- 次の人 ----
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
    const ground = getComputedStyle(section).backgroundColor.match(/\d+/g).slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('');
    /** 最近出た前髪。同じ髪型が続かないようにする */
    const fronts = [face.front];
    /** 最近出た背景 */
    const papers = [face.bg];
    let turn = 0;
    /** 次の人。いまの人の3か所だけを替える。髪は、台紙の色と見分けられる物だけ */
    const another = (third) => {
      let next = face;
      for (let i = 0; i < 80; i++) {
        const other = K.randomFace();
        next = { ...face };
        for (const k of [...HAIR, ...LOOKS, ...third]) next[k] = other[k];
        if (third.includes('bg')) next.bg = nextBg(face.bg, { recent: papers.slice(-2), ok: (i) => far(K.BGS[i], `#${ground}`) > 90 && far(K.BGS[i], K.HAIRS[next.hairColor]) > 70 });
        next = K.wornFace(next);
        const paper = K.BGS[next.bg];
        if (fronts.includes(next.front) || next.eye === face.eye || next.mouth === face.mouth || next[third[0]] === face[third[0]]) continue;
        if (far(paper, `#${ground}`) > 90 && far(paper, K.HAIRS[next.hairColor]) > 70) break;
      }
      fronts.push(next.front);
      if (next.bg !== face.bg) papers.push(next.bg);
      if (fronts.length > 10) fronts.shift();
      return next;
    };
    let goal = face;
    /** この振れで替える紙の組と、替え終わった数 */
    let steps = [];
    let done = 0;
    const plan = () => {
      const third = THIRDS[turn++ % THIRDS.length];
      goal = another(third);
      steps = [HAIR, LOOKS, third].filter((keys) => keys.some((k) => face[k] !== goal[k]));
      done = 0;
    };
    const swap = () => {
      face = { ...face, ...Object.fromEntries(steps[done++].map((k) => [k, goal[k]])) };
      draw(true);
    };

    // ---- 決まる ----
    /** 紙が全部たたきつけられるまでの時間 */
    const landed = () => RAISE + (finalPly + 1) * NEXT + T.slam;
    const impact = () => {
      const free = (el) => el.getAnimations().forEach((a) => a.cancel());
      const { ms, curve } = spring(T.popStiff, T.popDamp);
      free(stack);
      const size = stack.offsetWidth;
      // 文のほうへ飛ぶ紙片は、文の手前で止まる長さにする（文が左にある並びと、上にある並び）
      const [card, say] = [stack, section.querySelector('.say')].map((el) => el.getBoundingClientRect());
      const beside = say.right <= card.left;
      const room = Math.min(1, Math.max(0, beside ? card.left - say.right : card.top - say.bottom) / (size * 0.26));
      stack.animate([{ transform: `scale(${T.punch})`, easing: curve }, { transform: 'none' }], { duration: ms });
      const pin = stage.parentElement;
      free(pin);
      pin.animate([{ transform: 'translateY(12px)', easing: curve }, { transform: 'none' }], { duration: ms });
      scraps.forEach((el, i) => {
        free(el);
        const turn = ((i + (i % 2) * 0.35) / scraps.length) * 360;
        // 四角い台紙のふちまでの遠さ。そこから外へ飛び出す
        const rad = (turn * Math.PI) / 180;
        const edge = (0.5 * size) / Math.max(Math.abs(Math.sin(rad)), Math.abs(Math.cos(rad)));
        const fit = (beside ? turn > 225 && turn < 315 : turn > 315 || turn < 45) ? room : 1;
        const go = (far, long) => `rotate(${turn}deg) translateY(${-far}px) scaleY(${long * fit})`;
        el.animate(
          [{ opacity: 1, transform: go(edge * 0.86, 0.6), easing: 'cubic-bezier(.1,.8,.3,1)' }, { opacity: 1, transform: go(edge + size * (i % 2 ? 0.1 : 0.15) * fit, 1), offset: 0.45, easing: 'ease-in' }, { opacity: 1, transform: go(edge + size * (i % 2 ? 0.17 : 0.24) * fit, 0) }],
          { duration: 560 },
        );
      });
    };

    // ---- くり返し ----
    let near = false;
    let raf = 0;
    let timer = 0;
    let last = 0;
    /** この振れが始まってからの時間（見えている間だけ進む）。null は、決まって見せている間 */
    let t = null;
    /** どちら側へ振れるか（-1: 左 / 1: 右） */
    let side = 1;
    let shutting = false;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    /** t … 振れ始めてからの時間。Infinity は、決まった形 */
    const place = (at) => {
      const size = stack.offsetWidth;
      const wide = stage.clientWidth > stage.clientHeight;
      const passed = at - UNFOLD - T.swing;
      const shut = passed >= 0;
      // front: 正面へ向き直った割合 / lift: 構えて浮く割合 / down(i): 奥から i 番目の紙が落ちた割合
      const front = shut ? smooth(0, RAISE, passed) : 1 - smooth(0, UNFOLD, at);
      const lift = shut ? smooth(0, RAISE, passed) * T.lift : 0;
      const down = (i) => (shut ? Math.min(1, Math.max(0, (passed - RAISE - i * NEXT) / T.slam)) ** 3 : front);
      // 振れきった後も、止まらずにゆっくり回り続ける
      const sway = 0.76 + 0.24 * smooth(0, UNFOLD + T.swing, at);
      const yaw = ((wide ? T.yaw : T.yaw * 0.85) * side * sway + tilt.x * 7) * (1 - front);
      const pitch = (T.pitch + tilt.y * -5) * (1 - front);
      const gap = T.spread * size * (1 + lift);
      const scale = 1 - (1 - T.shrink) * (1 - front) + lift * 0.12 * (1 - down(finalPly));
      // 入れ子の立体（preserve-3d）に頼らず、紙1枚ずつに遠近まで入れて置く（ブラウザによって平らにつぶれるのを防ぐ）
      const view = `perspective(${DISTANCE}px) scale(${scale}) rotateX(${-pitch}deg) rotateY(${yaw}deg)`;
      back.style.transform = `${view} translateZ(${-gap * 5 * (1 - down(0))}px)`;
      plies.forEach((p, i) => { p.el.style.transform = `${view} translateZ(${(p.at - 5) * gap * (1 - down(order[i]))}px)`; });
    };
    const frame = (now) => {
      raf = 0;
      // 設定が替わった知らせより先に、次のコマが来ることがある
      if (calm.matches) return wake();
      if (t === null || !near || document.hidden) return;
      t += Math.min(50, now - last);
      last = now;
      tilt.x += (tilt.tx - tilt.x) * 0.08;
      tilt.y += (tilt.ty - tilt.y) * 0.08;
      const swung = (t - UNFOLD * 0.5) / (T.swing + UNFOLD * 0.5);
      if (done < steps.length && swung >= FROM + ((TO - FROM) * done) / steps.length) swap();
      if (!shutting && t >= UNFOLD + T.swing) {
        // 閉じる前に、残りの細かい所（鼻や口の位置など）も次の人にそろえる
        shutting = true;
        face = goal;
        done = steps.length;
        draw(false);
      }
      if (t >= UNFOLD + T.swing + landed()) {
        t = null;
        place(Infinity);
        impact();
        side = -side;
        rest(T.hold);
        return;
      }
      place(t);
      raf = requestAnimationFrame(frame);
    };
    /** 決まった似顔絵を見せて、待つ（この間は何も計算しない） */
    const rest = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!near || document.hidden || calm.matches) return;
        plan();
        shutting = false;
        t = 0;
        go();
      }, ms);
    };
    const go = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    };
    /** 見え始めた・表に戻った・大きさや設定が替わった */
    const wake = () => {
      if (calm.matches) {
        clearTimeout(timer);
        cancelAnimationFrame(raf);
        raf = 0;
        // 替わっている途中なら、次の人にそろえてから止める（2人が混ざった顔のまま止まらないように）
        if (t !== null) {
          t = null;
          face = goal;
          draw(false);
        }
        place(UNFOLD + T.swing * 0.99);
        return;
      }
      if (t === null) place(Infinity);
      if (!near || document.hidden) return clearTimeout(timer);
      if (t === null) rest(T.hold * 0.6);
      else go();
    };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }, { threshold: 0.3 }).observe(section);
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; tilt.tx = (e.clientX / innerWidth) * 2 - 1; tilt.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
    for (const [on, type] of [[window, 'resize'], [document, 'visibilitychange'], [calm, 'change']]) on.addEventListener(type, wake);
    draw(false);
    wake();
  };
})();
