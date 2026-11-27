/* Wayfinding redesign: shared pictogram set, signage type that reacts to the cursor, email copy. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Pictogram set (48×48 grid, every stroke drawable) ----------
     Each one is a piece of Ben's story or a kind of project. */
  const P = 'pathLength="1"';
  const ICONS = {
    plane:   `<path ${P} d="M24 5v34"/><path ${P} d="M6 27l18-9 18 9"/><path ${P} d="M16 42l8-5 8 5"/>`,
    card:    `<rect ${P} x="5" y="11" width="38" height="26"/><circle ${P} cx="15" cy="21" r="3.5"/><path ${P} d="M9 32c2-5 10-5 12 0"/><path ${P} d="M26 24l4 4 8-8"/>`,
    bowl:    `<path ${P} d="M7 25h34c0 9-7 14-17 14S7 34 7 25z"/><path ${P} d="M30 5l-8 16"/><path ${P} d="M37 7l-9 14"/><path ${P} d="M18 43h12"/>`,
    laptop:  `<rect ${P} x="10" y="9" width="28" height="21"/><path ${P} d="M4 35h40l-3 5H7z"/><path ${P} d="M20 15l-4 4.5 4 4.5"/><path ${P} d="M28 15l4 4.5-4 4.5"/>`,
    temple:  `<path ${P} d="M24 3v7"/><path ${P} d="M13 19l11-9 11 9"/><path ${P} d="M7 29l17-12 17 12"/><path ${P} d="M11 29v13M37 29v13"/><path ${P} d="M5 43h38"/><path ${P} d="M20 43v-8h8v8"/>`,
    tower:   `<path ${P} d="M24 3v40"/><path ${P} d="M17 19h14l-3 6h-8z"/><path ${P} d="M20 25l-4 18M28 25l4 18"/><path ${P} d="M11 44h26"/>`,
    braces:  `<path ${P} d="M18 7h-4v12l-5 5 5 5v12h4"/><path ${P} d="M30 7h4v12l5 5-5 5v12h-4"/>`,
    plug:    `<path ${P} d="M18 4v8M30 4v8"/><path ${P} d="M12 12h24v9a12 12 0 0 1-24 0z"/><path ${P} d="M24 33v11"/>`,
    wrench:  `<path ${P} d="M29 6a10 10 0 0 0-7 14L6 36l6 6 16-16a10 10 0 0 0 14-7l-6 4-6-6 4-6z"/>`,
    tile:    `<rect ${P} x="7" y="7" width="34" height="34"/><path ${P} d="M31 18a8 8 0 1 0 0 12v-6h-6"/>`,
    mail:    `<rect ${P} x="5" y="11" width="38" height="26"/><path ${P} d="M5 11l19 15 19-15"/>`,
    doc:     `<path ${P} d="M11 4h18l8 8v32H11z"/><path ${P} d="M29 4v8h8"/><path ${P} d="M17 22h14M17 29h14M17 36h8"/>`,
    branch:  `<circle ${P} cx="14" cy="9" r="4"/><circle ${P} cx="14" cy="39" r="4"/><circle ${P} cx="34" cy="17" r="4"/><path ${P} d="M14 13v22"/><path ${P} d="M34 21c0 9-20 6-20 14"/>`,
    people:  `<circle ${P} cx="16" cy="10" r="4.5"/><circle ${P} cx="33" cy="10" r="4.5"/><path ${P} d="M9 42V20h14v22"/><path ${P} d="M26 42V20h14v22"/>`,
    pin:     `<path ${P} d="M24 44S10 29 10 19a14 14 0 0 1 28 0c0 10-14 25-14 25z"/><circle ${P} cx="24" cy="19" r="5"/>`,
    arrow:   `<path ${P} d="M7 24h32"/><path ${P} d="M27 12l12 12-12 12"/>`,
    down:    `<path ${P} d="M24 7v32"/><path ${P} d="M12 27l12 12 12-12"/>`,
    out:     `<path ${P} d="M14 34L36 12"/><path ${P} d="M18 12h18v18"/>`,
  };
  window.pictogram = (name, cls = '') => `<svg class="pic ${cls}" viewBox="0 0 48 48" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  document.querySelectorAll('[data-icon]').forEach((el, i) => {
    el.insertAdjacentHTML('afterbegin', window.pictogram(el.dataset.icon, reduce ? '' : 'draw'));
    const svg = el.querySelector('svg'); svg.style.setProperty('--delay', (+el.dataset.delay || i * 0.06) + 's');
    // Hovering a sign redraws its pictogram
    const host = el.closest('a, button, [data-redraw]') || el;
    if (!reduce) host.addEventListener('mouseenter', () => { svg.classList.remove('draw'); void svg.getBoundingClientRect(); svg.style.setProperty('--delay', '0s'); svg.classList.add('draw'); });
  });

  /* ---------- Signage type that squeezes under the cursor ----------
     Letters near the pointer narrow and lighten (Archivo wdth 112→62, wght 900→250). */
  const chars = [];
  document.querySelectorAll('[data-rubber] .line').forEach(line => {
    const text = line.textContent; line.textContent = '';
    [...text].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true'); line.append(s); chars.push(s); });
  });
  if (chars.length && !reduce) {
    let tx = -9999, ty = -9999, px = tx, py = ty, active = false;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!active) { px = tx; py = ty; } active = true; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { active = false; });
    const ease = x => x * x * (3 - 2 * x), start = performance.now();
    (function frame(now) {
      const t = (now - start) / 1000;
      const host = chars[0].closest('[data-rubber]').getBoundingClientRect();
      if (host.bottom > 0 && host.top < innerHeight) {
        px += (tx - px) * 0.2; py += (ty - py) * 0.2;
        const rects = chars.map(c => c.getBoundingClientRect());
        chars.forEach((ch, i) => {
          let e = 0;
          if (fine && active) { const r = rects[i]; e = ease(Math.max(0, 1 - Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py) / 300)); }
          else if (!fine) e = 0.45 * (0.5 + 0.5 * Math.sin(t * 1.3 - i * 0.55));   // phones: slow wave
          ch.style.fontVariationSettings = `"wdth" ${(112 - 50 * e).toFixed(1)}`;
          ch.style.fontWeight = Math.round(900 - 650 * e);
        });
      }
      requestAnimationFrame(frame);
    })(start);
  }

  /* ---------- Copy email ---------- */
  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    const label = copy.querySelector('span') || copy;
    try { await navigator.clipboard.writeText(copy.dataset.email); label.textContent = 'Copied'; }
    catch (e) { label.textContent = copy.dataset.email; }
    setTimeout(() => { label.textContent = 'Copy address'; }, 1800);
  });
})();
