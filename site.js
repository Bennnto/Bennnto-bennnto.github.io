/* Shared behaviour: fitted giant type (reveal + pointer-weight), Toronto clock,
   light/dark toggle (remembered across pages) and email copy. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Giant type: split into letters, fit to width, reveal once ---------- */
  const BASE = 800, LIGHT = 100;
  const fits = [...document.querySelectorAll('.fit')].map(el => {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.textContent = '';
    const inner = document.createElement('span');
    inner.setAttribute('aria-hidden', 'true');
    const chars = [...text].map((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = c === ' ' ? ' ' : c; s.style.setProperty('--i', i);
      inner.append(s); return s;
    });
    el.append(inner);
    return { el, inner, chars, w: chars.map(() => BASE) };
  });

  function fit() {
    fits.forEach(f => {
      const pad = parseFloat(getComputedStyle(f.el).paddingLeft) * 2;
      const avail = f.el.clientWidth - pad;
      f.el.style.fontSize = '100px';
      const w = f.inner.getBoundingClientRect().width;
      if (w) f.el.style.fontSize = Math.min(100 * avail / w * 0.995, innerHeight * 0.48) + 'px';
    });
  }
  fit();
  addEventListener('resize', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  requestAnimationFrame(() => requestAnimationFrame(() => fits.forEach(f => f.el.classList.add('in'))));

  /* Letters near the pointer turn light, then settle back to bold */
  if (!reduce && fits.length && matchMedia('(hover: hover)').matches) {
    let px = -1e4, py = -1e4, running = false;
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!running) { running = true; requestAnimationFrame(tick); } }, { passive: true });
    document.addEventListener('pointerleave', () => { px = py = -1e4; });
    function tick() {
      let moving = false;
      const R = Math.max(200, innerWidth * 0.22);
      fits.forEach(f => {
        const box = f.el.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) return;
        f.chars.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
          const target = BASE - (BASE - LIGHT) * Math.max(0, 1 - d / R) ** 1.3;
          f.w[i] += (target - f.w[i]) * 0.14;
          if (Math.abs(target - f.w[i]) > 0.5) moving = true;
          c.style.fontWeight = Math.round(f.w[i]);
        });
      });
      if (moving) requestAnimationFrame(tick); else running = false;
    }
  }

  /* ---------- Local time in Toronto ---------- */
  const clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' });
    const set = () => clocks.forEach(c => { c.textContent = 'Toronto, ' + fmt.format(new Date()); });
    set(); setInterval(set, 15000);
  }

  /* ---------- Light / dark ---------- */
  const KEY = 'bv-theme';
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const btn = document.getElementById('theme');
  if (btn) {
    const label = () => { btn.textContent = isDark() ? 'Light' : 'Dark'; btn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode'); };
    label();
    btn.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try { localStorage.setItem(KEY, root.dataset.theme); } catch (e) {}
      label();
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', label);
  }

  /* ---------- Copy email ---------- */
  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; }
    catch (e) { copy.textContent = copy.dataset.email; }
    setTimeout(() => { copy.textContent = 'Copy address'; }, 1800);
  });
})();
