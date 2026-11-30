/* 프로필 입장 모션. ProfileIntro 가 그린 DOM 을 WAAPI 로 움직이기만 한다. transform 과 opacity 만 쓴다. */

const EASE = {
  out: 'cubic-bezier(.16,1,.3,1)',
  back: 'cubic-bezier(.34,1.56,.64,1)',
  inOut: 'cubic-bezier(.65,0,.35,1)',
};
export const INTRO_MS = { gold: 2400, silver: 2300, bronze: 2200, orange: 1900, decode: 2000 };
const MEDAL = { gold: { sparks: 3, sheens: 2 }, silver: { sparks: 2, sheens: 1 }, bronze: { sparks: 1, sheens: 1 } };
const FLOW_MS = 9000;
const SCRAMBLE_STEP_MS = 45;

export const medalSparks = variant => 2 + (MEDAL[variant]?.sparks ?? 0);
export const medalSheens = variant => MEDAL[variant]?.sheens ?? 0;

/** 자리마다 0~9 띠를 깔고 목표 숫자까지 굴린다. 목표는 data-odo 에서 읽어 두 번 불려도 같다. */
function odometer(el, ctx, at, step, d) {
  if (!el) return;
  const target = el.dataset.odo;
  el.textContent = '';
  let i = 0;
  for (const ch of target) {
    if (!/\d/.test(ch)) { el.append(ch); continue; }
    const n = Number(ch);
    const col = document.createElement('span');
    const size = document.createElement('span');
    const strip = document.createElement('span');
    col.className = 'pi-odo'; size.className = 'pi-odo-size'; strip.className = 'pi-odo-strip';
    size.textContent = ch;
    for (let k = 0; k <= 10 + n; k++) strip.append(Object.assign(document.createElement('span'), { textContent: String(k % 10) }));
    col.append(size, strip);
    el.append(col);
    ctx.anim(strip, [{ transform: 'translateY(0)' }, { transform: `translateY(-${10 + n}em)` }], { at: at + i * step, d: d + i * 40 });
    i++;
  }
}

function scrambleChar(ch) {
  if (/\d/.test(ch)) return String(Math.floor(Math.random() * 10));
  if (/[A-Za-z]/.test(ch)) return 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz'[Math.floor(Math.random() * 46)];
  if (/[가-힣]/.test(ch)) return String.fromCharCode(0xAC00 + Math.floor(Math.random() * 11172));
  return ch;
}

/** 글자가 뒤섞이다 왼쪽부터 고정된다. 너무 빨리 바뀌면 깜빡이므로 45ms 마다만 바꾼다. */
function scramble(el, ctx, at, d) {
  const chars = [...el.dataset.scramble];
  let lastStep = -1;
  el.textContent = chars.map(scrambleChar).join('');
  ctx.tick(at, d, (p, elapsed) => {
    const step = Math.floor(elapsed / SCRAMBLE_STEP_MS);
    if (p < 1 && step === lastStep) return;
    lastStep = step;
    const lock = Math.floor(p * chars.length);
    el.textContent = chars.map((ch, i) => (i < lock || p >= 1 ? ch : scrambleChar(ch))).join('');
  });
}

function rollIn(root, ctx, variant) {
  const q = sel => root.querySelector(sel);
  ctx.anim(q('.pi-panel'), [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { d: 520, easing: EASE.inOut });
  ctx.anim(q('.pi-top'), [{ opacity: 0 }, { opacity: 1 }], { at: 360, d: 300 });
  ctx.anim(q('.pi-pos'), [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { at: 1500, d: 420, easing: EASE.back });
  odometer(q('.pi-rank'), ctx, 380, 120, 900);
  ctx.anim(q('.pi-avatar'), [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { at: 820, d: 420, easing: EASE.back });
  root.querySelectorAll('.pi-mask > span').forEach((el, i) => ctx.anim(el, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { at: 900 + i * 90, d: 520 }));
  root.querySelectorAll('.pi-stat').forEach((row, i) => {
    ctx.anim(row, [{ opacity: 0, transform: 'translateX(-12px)' }, { opacity: 1, transform: 'translateX(0)' }], { at: 1100 + i * 110, d: 380 });
    odometer(row.querySelector('[data-odo]'), ctx, 1150 + i * 110, 45, 700);
  });
  if (MEDAL[variant]) medalLight(root, ctx, variant);
}

function medalLight(root, ctx, variant) {
  const aura = root.querySelector('.pi-aura');
  ctx.anim(aura, [{ opacity: 0 }, { opacity: 0.55 }], { at: 200, d: 1400, easing: 'ease-out' });
  const drift = [
    ['translate(-6%, -4%) scale(.95)', 'translate(10%, 8%) scale(1.12)'],
    ['translate(8%, -6%) scale(1.05)', 'translate(-12%, 6%) scale(.92)'],
    ['translate(-4%, 6%) scale(1)', 'translate(8%, -8%) scale(1.15)'],
  ];
  if (!ctx.reduced) aura.querySelectorAll('i').forEach((blob, i) => ctx.anim(blob,
    [{ transform: drift[i][0] }, { transform: drift[i][1] }],
    { d: FLOW_MS + i * 1300, direction: 'alternate', iterations: 2, easing: 'ease-in-out', flow: true }));

  const tier = root.querySelector('.pi-tier');
  ctx.anim(tier.querySelector('svg'), [
    { transform: 'perspective(300px) rotateY(-90deg) scale(.3)', opacity: 0 },
    { transform: 'perspective(300px) rotateY(12deg) scale(1.15)', opacity: 1, offset: 0.65 },
    { transform: 'perspective(300px) rotateY(0) scale(1)', opacity: 1 },
  ], { at: 760, d: 700 });
  ctx.anim(tier.querySelector('.pi-halo'), [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 0.9, offset: 0.4 }, { transform: 'scale(1)', opacity: 0.35 }], { at: 900, d: 900 });
  ctx.anim(tier.querySelector('.pi-tier-label'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { at: 1250, d: 360 });
  tier.querySelectorAll('.pi-spark').forEach((spark, i) => ctx.anim(spark,
    [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: `scale(${spark.dataset.k}) rotate(45deg)`, opacity: 1, offset: 0.5 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }],
    { at: 1300 + i * 170, d: 620, easing: 'ease-in-out', iterations: MEDAL[variant].sparks }));
  if (!ctx.reduced) root.querySelectorAll('.pi-sheen').forEach((sheen, i) => ctx.anim(sheen,
    [{ transform: 'translateX(-160%) rotate(14deg)' }, { transform: 'translateX(300%) rotate(14deg)' }],
    { at: 1350 + i * 900, d: 1100, easing: EASE.inOut }));
}

function decode(root, ctx) {
  root.querySelectorAll('.pi-frame i').forEach((el, i) => ctx.anim(el, [{ opacity: 0, transform: 'scale(1.8)' }, { opacity: 1, transform: 'scale(1)' }], { at: i * 60, d: 380 }));
  ctx.anim(root.querySelector('.pi-line'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { at: 150, d: 600, easing: EASE.inOut });
  const plan = [['.pi-crank', 300, 650], ['.pi-cname', 700, 700], ['.pi-chandle', 800, 600], ['.pi-grid [data-scramble]', 1100, 700]];
  for (const [sel, at, d] of plan) root.querySelectorAll(sel).forEach((el, i) => {
    ctx.anim(el, [{ opacity: 0 }, { opacity: 1 }], { at: at + i * 120, d: 1 });
    scramble(el, ctx, at + i * 120, d);
  });
  ctx.anim(root.querySelector('.pi-avatar'), [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.2, offset: 0.4 }, { opacity: 1 }], { at: 650, d: 420, easing: 'linear' });
  root.querySelectorAll('.pi-k').forEach((el, i) => ctx.anim(el, [{ opacity: 0 }, { opacity: 1 }], { at: 200 + i * 90, d: 300 }));
}

/**
 * 입장 모션을 재생하고 조작기를 돌려준다.
 * @param {HTMLElement} root ProfileIntro 의 루트
 * @param {'gold'|'silver'|'bronze'|'orange'|'decode'} variant
 * @param {{ reduced?: boolean }} [options]
 */
export function playIntro(root, variant, { reduced = false } = {}) {
  const tickers = [];
  const flows = new Set();
  const ctx = {
    reduced,
    anim(el, frames, { at = 0, d = 500, easing = EASE.out, iterations = 1, direction = 'normal', flow = false } = {}) {
      if (!el) return;
      const animation = el.animate(frames, { delay: at, duration: d, easing, iterations, direction, fill: 'both' });
      if (flow) flows.add(animation);
    },
    tick(at, d, fn) { tickers.push({ at, d, fn, done: false }); },
  };
  if (variant === 'decode') decode(root, ctx); else rollIn(root, ctx, variant);
  ctx.anim(root.querySelector('.pi-bar b'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { d: INTRO_MS[variant], easing: 'linear' });

  const run = elapsed => {
    let live = false;
    for (const t of tickers) {
      if (t.done) continue;
      const p = Math.min(1, Math.max(0, (elapsed - t.at) / t.d));
      if (elapsed >= t.at) t.fn(p, elapsed);
      if (p >= 1) t.done = true; else live = true;
    }
    return live;
  };
  const start = performance.now();
  let raf = 0;
  const loop = now => { raf = run(now - start) ? requestAnimationFrame(loop) : 0; };
  raf = requestAnimationFrame(loop);
  const animations = () => root.getAnimations({ subtree: true });

  const controller = {
    /** 마지막 장면으로 건너뛴다. 메달 배경 흐름은 그대로 이어진다. */
    finish() {
      cancelAnimationFrame(raf);
      animations().filter(a => !flows.has(a)).forEach(a => a.finish());
      run(Infinity);
    },
    cancel() {
      cancelAnimationFrame(raf);
      animations().forEach(a => a.cancel());
    },
    /** 영상 캡처처럼 시간을 직접 옮길 때 쓴다. */
    seek(ms) {
      cancelAnimationFrame(raf);
      animations().forEach(a => { a.pause(); a.currentTime = ms; });
      tickers.forEach(t => { t.done = false; });
      run(ms);
    },
  };
  if (reduced) controller.finish();
  return controller;
}
