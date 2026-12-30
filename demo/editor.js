// 役割: 似顔絵づくりのページ。URL の # に顔があれば、その顔から。無ければ、開くたびにちがう顔から始める。
// 変えるたびに # を書き替える（つくった顔は、読み直しても、説明ページへ戻っても残る。手を付けていないランダムな顔は、説明ページへ持ち帰らない）。
// 絵は、PNG・SVG で保存できる。絵のファイルを共有できる、さわる画面の端末（スマホ・タブレット）では、共有のボタンも出す（OS の共有の画面へ PNG を渡す）。
(() => {
  const { lang, copy, save, toHash, fromHash, setIcon } = window.demo;
  const $ = (q) => document.querySelector(q);
  const TEXT = { en: { title: 'Make a face', back: 'Back', copy: 'Copy the face code', save: 'Save as', share: 'Share', post: 'Layered some paper, got a portrait. #kirigao' }, ja: { title: '顔をつくる', back: 'もどる', copy: '顔の符号をコピー', save: '保存:', share: '共有', post: '紙を重ねて、似顔絵をつくった。 #kirigao' } }[lang.get()];
  const root = document.documentElement;
  const editor = $('#editor');
  /** 残す顔（# の顔。ランダムな顔のままなら null）と、いま見せている顔 */
  let kept;
  let now;

  root.lang = lang.get();
  editor.setAttribute('lang', root.lang);
  document.title = `${TEXT.title} — kirigao`;
  $('#back').setAttribute('aria-label', TEXT.back);
  $('#copyCode').setAttribute('aria-label', TEXT.copy);
  $('#png').setAttribute('aria-label', `${TEXT.save} PNG`);
  $('#svg').setAttribute('aria-label', `${TEXT.save} SVG`);

  const show = (next) => {
    now = next;
    $('#codeText').textContent = now.code;
    $('#back').href = `index.html${kept ? toHash(now) : ''}`;
  };
  const load = (next) => { editor.colors = next.colors; editor.code = next.code; show(next); };
  /** # の顔から始める。無い・読めない時は、ランダムな顔 */
  const start = () => { kept = fromHash(); load(kept ?? { code: window.kirigao.toCode(window.kirigao.randomFace()), colors: {} }); };
  start();
  editor.addEventListener('change', (e) => {
    kept = { code: e.detail.code, colors: e.detail.colors ?? {} };
    show(kept);
    history.replaceState(null, '', toHash(now));
  });
  addEventListener('hashchange', () => { if (location.hash !== toHash(now)) start(); });

  $('#copyCode').addEventListener('click', () => copy(now.code, $('#copyCode .ico')));
  $('#svg').addEventListener('click', () => save(new Blob([editor.toSVG({ size: 1024 })], { type: 'image/svg+xml' }), 'kirigao.svg'));

  // ---- PNG（保存と共有で、同じ絵）。同じ顔なら、作り直さない（2回目からは、待たずに渡せる） ----
  let shot = { key: '' };
  const png = () => {
    const key = toHash(now);
    if (shot.key !== key) {
      const mine = { key, blob: null };
      // 作れなかった時は、覚えずに終える（次に押した時に、作り直す）
      mine.wait = editor.toBlob({ size: 1024 }).then((blob) => (mine.blob = blob), () => { if (shot === mine) shot = { key: '' }; return null; });
      shot = mine;
    }
    return shot;
  };
  $('#png').addEventListener('click', async () => { const s = png(); const blob = s.blob ?? (await s.wait); if (blob) save(blob, 'kirigao.png'); });

  // ---- 共有（スマホ・タブレット）: PNG を、OS の共有の画面へ渡す（X・Instagram などに、絵として付けられる） ----
  /** この端末は、PNG（と、足した物）を共有へ渡せるか */
  const can = (more) => {
    try { return navigator.canShare?.({ files: [new File([''], 'kirigao.png', { type: 'image/png' })], ...more }) === true; } catch { return false; }
  };
  const canShare = matchMedia('(any-pointer:coarse)').matches && can();
  if (canShare) {
    const button = $('#share');
    const apple = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent);
    if (!apple) setIcon(button.firstElementChild, 'nodes');
    // 文も一緒に渡す（文を受け取るアプリでは、投稿の文に使われる。受け取らないアプリでは、絵だけが渡る）。
    // iPhone・iPad は絵だけ: 文を付けると絵のほうが渡らない、という報告がある（WebKit の不具合 251500。直ったかは確かめていない）
    const more = !apple && can({ text: TEXT.post }) ? { text: TEXT.post } : {};
    button.setAttribute('aria-label', TEXT.share);
    button.hidden = false;
    // 指が触れた時に、作り始める（離して click が来るまでの間に、少しでも進めておく）
    button.addEventListener('pointerdown', png);
    let busy = false;
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      try {
        const s = png();
        // 作り終えていれば、待たずに共有の画面を出す（共有は、押した操作のすぐ後でないと、端末に断られる）
        const blob = s.blob ?? (await s.wait);
        if (!blob) return;
        try {
          await navigator.share({ files: [new File([blob], 'kirigao.png', { type: 'image/png' })], ...more });
        } catch (e) {
          // 自分でやめた時（AbortError）だけは、何もしない。ほかの理由で出せなかった時は、保存に切り替える（押しても何も起きない、を作らない）
          if (e.name !== 'AbortError') save(blob, 'kirigao.png');
        }
      } finally {
        busy = false;
      }
    });
  }

  const open = () => root.classList.add('ready');
  const paper = Object.assign(new Image(), { src: editor.getAttribute('grain') });
  Promise.race([Promise.all([document.fonts.ready, paper.decode().catch(() => {})]), new Promise((ok) => setTimeout(ok, 3000))]).then(() => requestAnimationFrame(() => requestAnimationFrame(open)));
})();
