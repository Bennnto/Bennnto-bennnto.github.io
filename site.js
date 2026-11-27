/* Shared interactions for the redesigned landing page and projects page */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789{}[]<>/=+*#λ';
  const rnd = s => s[Math.floor(Math.random() * s.length)];

  /* ---------- Ambient + cursor elements (injected so pages stay clean) ---------- */
  document.body.insertAdjacentHTML('afterbegin',
    '<div class="ambient" aria-hidden="true"><div class="wash"></div><div class="dots"></div></div>' +
    '<div class="cursor" aria-hidden="true"></div><div class="ring" aria-hidden="true"><span>OPEN</span></div>' +
    '<div class="curtain" aria-hidden="true"><span></span></div><div class="toast" role="status"></div>');
  const wash = $('.wash'), dots = $('.dots'), cur = $('.cursor'), ring = $('.ring'), ringLabel = $('.ring span');
  const curtain = $('.curtain'), toastEl = $('.toast'), header = $('header');
  const toast = msg => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastEl._h); toastEl._h = setTimeout(() => toastEl.classList.remove('on'), 2200); };

  /* ---------- Decode text effect ---------- */
  function scramble(el, finalText, dur = 700) {
    if (reduce) { el.textContent = finalText; return; }
    const start = performance.now(); cancelAnimationFrame(el._raf);
    const step = now => {
      const p = Math.min(1, (now - start) / dur), solved = Math.floor(p * finalText.length);
      let out = '';
      for (let i = 0; i < finalText.length; i++) out += i < solved || finalText[i] === ' ' ? finalText[i] : rnd(GLYPHS);
      el.textContent = out;
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }

  /* ---------- Giant headline: split into letters ---------- */
  $$('[data-split]').forEach(row => {
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        [...n.textContent].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true'); f.append(s); });
        n.replaceWith(f);
      } else walk(n);
    });
    walk(row);
  });
  // Depth layers inside tilting blocks (the separate `translate` property leaves entrance animations alone)
  // Tilt + depth only with a mouse on a wide screen; on phones the letters still react to the drifting light
  const depth = !reduce && fine && innerWidth >= 760;
  if (depth) $$('[data-z]').forEach(el => { el._z = +el.dataset.z; el.style.translate = `0 0 ${el._z}px`; });

  /* ---------- Rotating word ---------- */
  const rot = $('#rot');
  if (rot && !reduce) {
    const words = rot.dataset.words.split('|'); let wi = 0;
    setInterval(() => { wi = (wi + 1) % words.length; scramble(rot, words[wi], 600); }, 2800);
  }

  /* ---------- Project names: 3D cube that rolls on hover ---------- */
  $$('[data-cube]').forEach(el => {
    const txt = el.textContent, a = el.closest('a');
    el.textContent = '';
    const cube = document.createElement('span'); cube.className = 'cube';
    const f1 = document.createElement('span'); f1.className = 'face f1'; f1.textContent = txt;
    const f2 = document.createElement('span'); f2.className = 'face f2'; f2.textContent = txt; f2.setAttribute('aria-hidden', 'true');
    cube.append(f1, f2); el.append(cube);
    a.addEventListener('mouseenter', () => scramble(f2, txt, 550));
    a.addEventListener('focus', () => scramble(f2, txt, 550));
  });

  /* ---------- Toronto clock ---------- */
  const clock = $('#clock');
  if (clock) {
    const tick = () => { try { clock.textContent = new Date().toLocaleTimeString('en-CA', { timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) {} };
    tick(); setInterval(tick, 15000);
  }

  /* ---------- Cursor labels ---------- */
  let mx = innerWidth * 0.65, my = innerHeight * 0.4, rx = mx, ry = my, px = mx, py = my, lastMove = 0;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; lastMove = performance.now(); }, { passive: true });
  $$('a, button').forEach(el => {
    el.addEventListener('mouseenter', () => { const l = el.dataset.cursor || (el.closest('.projects') ? 'OPEN' : null); if (l) { ring.classList.add('big'); ringLabel.textContent = l; } });
    el.addEventListener('mouseleave', () => ring.classList.remove('big'));
  });

  /* ---------- Main animation loop ---------- */
  const chars = reduce ? [] : $$('.giant .ch');
  const tilts = depth ? $$('[data-tilt]') : [];
  const magnets = (reduce || !fine) ? [] : $$('[data-magnetic]');
  const t0 = performance.now();

  function frame(now) {
    if (!fine || now - lastMove > 5000) {        // idle or touch: the light drifts on its own
      const t = (now - t0) / 1000;
      mx = innerWidth * (0.5 + 0.36 * Math.sin(t * 0.33)); my = innerHeight * (0.45 + 0.3 * Math.sin(t * 0.47 + 1));
    }
    px += (mx - px) * 0.1; py += (my - py) * 0.1;
    rx += (mx - rx) * 0.22; ry += (my - ry) * 0.22;
    cur.style.transform = `translate(${mx}px, ${my}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    dots.style.setProperty('--mx', px + 'px'); dots.style.setProperty('--my', py + 'px');
    wash.style.transform = `translate(${px - 360}px, ${py - 360}px)`;
    if (header) header.classList.toggle('scrolled', scrollY > 10);

    if (chars.length && scrollY < innerHeight * 1.2) {
      // Letters near the cursor get thinner, lean away and come forward
      const rects = chars.map(ch => ch.getBoundingClientRect());
      chars.forEach((ch, k) => {
        const r = rects[k], dx = r.left + r.width / 2 - px, dy = r.top + r.height / 2 - py, d = Math.hypot(dx, dy) || 1;
        const near = Math.max(0, 1 - d / 340), e = near * near * (3 - 2 * near);
        ch.style.fontWeight = Math.round(900 - e * 760);
        ch.style.transform = `translate3d(${dx / d * e * 18}px, ${dy / d * e * 18}px, ${e * 60}px) rotate(${dx / d * e * -7}deg)`;
        ch.style.color = e > 0.05 ? `color-mix(in srgb, var(--accent) ${Math.round(e * 100)}%, var(--ink))` : '';
      });
    }
    const nx = px / innerWidth - 0.5, ny = py / innerHeight - 0.5;
    tilts.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      el.style.transform = `perspective(1100px) rotateY(${nx * 10}deg) rotateX(${ny * -8}deg)`;
    });
    // Magnetic buttons lean toward the cursor
    magnets.forEach(el => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = mx - cx, dy = my - cy, reach = Math.max(r.width, r.height) / 2 + 60;
      const pull = Math.hypot(dx, dy) < reach ? 0.3 : 0;
      el._mx = (el._mx || 0) + (dx * pull - (el._mx || 0)) * 0.2;
      el._my = (el._my || 0) + (dy * pull - (el._my || 0)) * 0.2;
      el.style.translate = `${el._mx}px ${el._my}px ${el._z || 0}px`;
    });
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- 3D scroll reveal ---------- */
  const items = $$('.reveal');
  items.forEach((el, k) => el.style.setProperty('--d', k % 5));
  const email = $('#email'), EMAIL = email ? email.textContent : '';
  let decoded = false;
  const show = el => {
    el.classList.add('shown');
    if (email && el.contains(email) && !decoded) { decoded = true; setTimeout(() => scramble(email, EMAIL, 1100), 350); }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0.12 });
    items.forEach(el => io.observe(el));
  } else items.forEach(show);
  addEventListener('scroll', () => items.forEach(el => { if (!el.classList.contains('shown') && el.getBoundingClientRect().top < innerHeight) show(el); }), { passive: true });

  /* ---------- Contact card tilt ---------- */
  const card = $('.card');
  if (card && !reduce && fine) {
    card.addEventListener('pointermove', e => {
      if (!card.classList.contains('shown')) return;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(1000px) rotateX(${(0.5 - y) * 6}deg) rotateY(${(x - 0.5) * 8}deg)`;
      card.style.setProperty('--gx', x * 100 + '%'); card.style.setProperty('--gy', y * 100 + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  }
  const copy = $('#copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(EMAIL); toast('Email copied ✓'); } catch (e) { toast(EMAIL); }
  });

  /* ---------- Project filters ---------- */
  const filters = $$('[data-filter]'), rows = $$('.projects li[data-cat]');
  if (filters.length) {
    filters.forEach(b => {
      const n = b.dataset.filter === 'all' ? rows.length : rows.filter(r => r.dataset.cat === b.dataset.filter).length;
      const sup = b.querySelector('sup'); if (sup) sup.textContent = n;
      b.addEventListener('click', () => {
        filters.forEach(x => x.setAttribute('aria-pressed', x === b));
        const f = b.dataset.filter;
        rows.forEach(r => r.classList.add('shown'));
        const keep = rows.filter(r => f === 'all' || r.dataset.cat === f);
        rows.forEach(r => { r.hidden = !keep.includes(r); });
        if (!reduce) keep.forEach((r, i) => r.animate(
          [{ opacity: 0, transform: 'perspective(900px) translateY(24px) rotateX(-25deg)' }, { opacity: 1, transform: 'none' }],
          { duration: 600, delay: i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
        const count = $('#count'); if (count) count.textContent = keep.length;
      });
    });
  }

  /* ---------- Page transitions between landing and projects ---------- */
  if (root.classList.contains('arrive')) {
    requestAnimationFrame(() => requestAnimationFrame(() => { curtain.classList.add('lift'); root.classList.remove('arrive'); }));
  }
  $$('a[data-page]').forEach(a => a.addEventListener('click', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    curtain.querySelector('span').textContent = a.dataset.page;
    curtain.classList.remove('lift'); void curtain.offsetWidth; curtain.classList.add('drop');
    try { sessionStorage.setItem('arrive', '1'); } catch (err) {}
    setTimeout(() => { location.href = a.href; }, reduce ? 0 : 750);
  }));
  // Coming back with the browser's back button: make sure the curtain is open
  addEventListener('pageshow', e => { if (e.persisted) { curtain.classList.remove('drop'); curtain.classList.add('lift'); } });
})();
