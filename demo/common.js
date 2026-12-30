// 役割: デモの2ページ（index.html・editor.html）で共通の物。先に ../dist/kirigao.global.js を読む。
// 入出力（window.demo）:
//   T … 触って決める数値 / GRAIN … 紙の質感の画像 / bounce(el) … 顔が替わったときの弾み（足元を支点に、縮んでから戻る）/ spring(固さ, おさまり) … ばねの { ms, curve }
//   nextBg(いまの番号, { recent, ok, rank }) … 次の背景の番号。似た系統には替えない / bgGap(番号, 番号) … 背景どうしの見た目の遠さ
//   ICONS・setIcon(el, 名前) / lang.get・lang.set（ブラウザに覚える） / copy(文字, 印の要素) / save(blob, 名前)
//   toHash({ code, colors }) … URL の # / fromHash() … # の顔（無い・読めないときは null） / faceNow() … # の顔（無い・読めないときは、はじめの顔）。ページのあいだは、この形で顔を渡す
(() => {
  const K = window.kirigao;
  /** 弾みの3つの値 */
  const T = { popFrom: 0.84, popStiff: 420, popDamp: 13, every: 1100, spread: 0.062, yaw: 40, pitch: 7, shrink: 0.9, swing: 2600, hold: 1800, lift: 0.5, slam: 110, punch: 0.88, dress: 2400, wave: 55, feed: 2600, fly: 620, hop: 0.6 };
  /** 紙の質感の画像（紙1枚ごとに貼る） */
  const GRAIN = '../assets/paper-grain.png';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SQUASH_MS = 45;
  const springy = CSS.supports('transition-timing-function', 'linear(0,1)');

  /** ばねの緩急（長さと、CSS の linear() の文字列） */
  const spring = (stiff, damp) => {
    const w = Math.sqrt(stiff);
    const z = Math.min(0.99, damp / (2 * w));
    const wd = w * Math.sqrt(1 - z * z);
    const end = Math.log(250) / (z * w);
    const at = (s) => 1 - Math.exp(-z * w * s) * (Math.cos(wd * s) + ((z * w) / wd) * Math.sin(wd * s));
    return { ms: end * 1000, curve: springy ? `linear(${Array.from({ length: 41 }, (_, i) => (i === 40 ? 1 : at((i / 40) * end).toFixed(3))).join(',')})` : 'cubic-bezier(.2,1.6,.4,1)' };
  };
  const bounce = (el) => {
    if (calm.matches) return;
    // 弾んでいる途中なら、いまの形から続ける
    const now = getComputedStyle(el).transform;
    el.getAnimations().forEach((a) => a.cancel());
    const { ms, curve } = spring(T.popStiff, T.popDamp);
    const low = `scale(${1 + (1 - T.popFrom) * 0.45},${T.popFrom})`;
    el.animate([{ transform: now, easing: 'ease-out' }, { transform: low, offset: SQUASH_MS / (SQUASH_MS + ms), easing: curve }, { transform: 'none' }], { duration: SQUASH_MS + ms });
  };

  // ---- 背景の色 ----
  /** 見た目の遠さを測るための座標（OKLab。色みの違いを、明るさの違いより重く見る） */
  const spot = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
    return [60 * (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s), 200 * (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s), 200 * (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s)];
  };
  const spots = K.BGS.map(spot);
  const bgGap = (a, b) => Math.hypot(...spots[a].map((v, i) => v - spots[b][i]));
  /** これより近い色は、替わっても同じ系統に見える（もも と さくら は 6、青 と そら は 14、青 と からし は 39） */
  const FRESH = 20;
  /** 次の背景の番号。いま（now。無ければ null）と似た系統は、必ず避ける。recent … 最近出た番号 / ok(番号) … ほかの条件（どちらも、合う色が無いときはゆるめる） / rank(番号) … 小さいほど先に選ぶ */
  const nextBg = (now, { recent = [], ok = () => true, rank = Math.random } = {}) => {
    const all = K.BGS.map((_, i) => i).filter((i) => now === null || bgGap(now, i) >= FRESH);
    const good = all.filter(ok);
    const pool = [good.filter((i) => !recent.includes(i)), good, all].find((p) => p.length);
    return pool.map((i) => [rank(i), i]).sort((a, b) => a[0] - b[0])[0][1];
  };

  // 最初の表示の幕は、消え終わったら外す（固定の全面の幕が残っていると、Safari が帯の色を幕から取ることがある）
  const cover = document.querySelector('#cover');
  cover.addEventListener('transitionend', (e) => { if (e.target === cover) cover.remove(); });

  const ICONS = {
    copy: '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M8 7.5h9.5v11H8z"/><path d="M4.5 14V3.5H14"/></svg>',
    down: '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5v10M6.5 9.5 11 14l4.5-4.5M4.5 18.5h13"/></svg>',
    done: '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 11.5 4.5 4.5 8.5-10"/></svg>',
    back: '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11H4.5M10.5 4.5 4 11l6.5 6.5"/></svg>',
    // 共有の印は、端末で見なれた形にする: iPhone・iPad は「箱から上向きの矢印」、ほかは「つながった3つの点」
    share: '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11 13.5V3M6.5 7.5 11 3l4.5 4.5M7.5 10.5h-3v8h13v-8h-3"/></svg>',
    nodes: '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4.5 5.5 11 16 17.5"/><g fill="currentColor" stroke="none"><circle cx="16" cy="4.5" r="3.1"/><circle cx="5.5" cy="11" r="3.1"/><circle cx="16" cy="17.5" r="3.1"/></g></svg>',
  };
  const setIcon = (el, name) => { el.innerHTML = ICONS[name]; };
  document.querySelectorAll('[data-ico]').forEach((el) => setIcon(el, el.dataset.ico));

  const lang = {
    get: () => { let v = null; try { v = localStorage.getItem('kirigao-lang'); } catch { /* 保存できない環境では、ブラウザの言語で決める */ } return v ?? (navigator.language?.startsWith('ja') ? 'ja' : 'en'); },
    set: (v) => { try { localStorage.setItem('kirigao-lang', v); } catch { /* 同上 */ } },
  };

  const done = (el) => { setIcon(el, 'done'); clearTimeout(el.timer); el.timer = setTimeout(() => setIcon(el, 'copy'), 1400); };
  const copy = async (text, el) => {
    try { await navigator.clipboard.writeText(text); } catch {
      // file:// や http の端末では、古い方法で写す
      const box = document.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position:fixed;opacity:0';
      document.body.append(box);
      box.select();
      const ok = document.execCommand('copy');
      box.remove();
      if (!ok) return;
    }
    done(el);
  };
  const save = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };

  const FIRST = 'f29b60a070633m33336331331001100k4c';
  const toHash = ({ code, colors = {} }) => `#${[code, ...Object.entries(colors).map(([k, v]) => `${k}=${v.slice(1)}`)].join('&')}`;
  const fromHash = () => {
    const [code, ...rest] = location.hash.slice(1).split('&');
    if (!K.fromCode(code)) return null;
    const colors = {};
    for (const [k, v] of rest.map((s) => s.split('='))) if (K.COLOR_KEYS.includes(k) && /^([\da-f]{3}|[\da-f]{6})$/i.test(v)) colors[k] = `#${v}`;
    return { code, colors };
  };

  /** ページが見せる顔（# が無い・読めないときは、はじめの顔） */
  const faceNow = () => fromHash() ?? { code: FIRST, colors: {} };

  window.demo = { T, GRAIN, calm, bounce, spring, nextBg, bgGap, setIcon, lang, copy, save, toHash, fromHash, faceNow };
})();
