/* Shared behaviour: the rubber name (both pages), the live lexer and email copy (landing page). */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Rubber name ----------
     Each letter's width and weight follow the cursor: tall and heavy at rest,
     wide and thin when the pointer comes close. */
  const W0 = 75, W1 = 100, G0 = 760, G1 = 240, RADIUS = 320;
  const chars = [];
  document.querySelectorAll('[data-rubber] .line').forEach(line => {
    const text = line.textContent; line.textContent = '';
    [...text].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true'); line.append(s); chars.push(s); });
  });
  const set = (ch, e) => { ch.style.fontVariationSettings = `"wdth" ${(W0 + (W1 - W0) * e).toFixed(1)}, "wght" ${Math.round(G0 + (G1 - G0) * e)}, "opsz" 96`; };

  if (chars.length && !reduce) {
    let px = -9999, py = -9999, tx = px, ty = py, active = false;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!active) { px = tx; py = ty; } active = true; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { active = false; });
    const start = performance.now();
    const ease = x => x * x * (3 - 2 * x);

    (function frame(now) {
      const t = (now - start) / 1000;
      const host = chars[0].closest('[data-rubber]').getBoundingClientRect();
      if (host.bottom > 0 && host.top < innerHeight) {
        px += (tx - px) * 0.18; py += (ty - py) * 0.18;
        const rects = chars.map(c => c.getBoundingClientRect());
        chars.forEach((ch, i) => {
          // Opening moment: one wave runs through the letters, then they settle
          const intro = Math.max(0, 1 - Math.abs(t * 9 - i - 2) / 2.5) * (t < 3 ? 1 : 0);
          let pull = 0;
          if (fine && active) {
            const r = rects[i], d = Math.hypot(r.left + r.width / 2 - px, r.top + r.height / 2 - py);
            pull = ease(Math.max(0, 1 - d / RADIUS));
          } else if (!fine && t > 3) {
            pull = 0.35 * (0.5 + 0.5 * Math.sin(t * 1.4 - i * 0.6)); // phones: a slow breathing wave
          }
          set(ch, Math.max(intro, pull));
        });
      }
      requestAnimationFrame(frame);
    })(start);
  }

  /* ---------- Live lexer ---------- */
  const input = document.getElementById('src');
  if (input) {
    const out = document.getElementById('tokens'), count = document.getElementById('token-count');
    const RULES = [
      ['comment', /^(#|\/\/)[^\n]*/],
      ['string', /^("([^"\\]|\\.)*"?|'([^'\\]|\\.)*'?)/],
      ['number', /^\d+(\.\d+)?/],
      ['keyword', /^(let|const|var|fn|def|func|if|else|elif|while|for|in|return|print|class|import|from|true|false|null|None|and|or|not)\b/],
      ['name', /^[A-Za-z_]\w*/],
      ['operator', /^(==|!=|<=|>=|=>|->|\+=|-=|\*\*|&&|\|\||[+\-*/%=<>!&|^~])/],
      ['punctuation', /^[()[\]{}.,;:]/],
      ['unknown', /^\S/],
    ];
    function lex(src) {
      const toks = []; let s = src;
      while (s.length) {
        const ws = s.match(/^\s+/); if (ws) { s = s.slice(ws[0].length); continue; }
        for (const [kind, re] of RULES) { const m = s.match(re); if (m) { toks.push([kind, m[0]]); s = s.slice(m[0].length); break; } }
      }
      return toks;
    }
    let prev = [];
    function render() {
      const toks = lex(input.value);
      out.textContent = '';
      toks.forEach(([kind, text], i) => {
        const li = document.createElement('li'); li.className = 'tok ' + kind;
        const code = document.createElement('code'); code.textContent = text;
        const label = document.createElement('span'); label.textContent = kind;
        li.append(code, label); out.append(li);
        // Only tokens that changed animate in, so typing feels like the lexer reacting
        const old = prev[i];
        if (!reduce && (!old || old[0] !== kind || old[1] !== text)) {
          li.animate([{ opacity: 0, transform: 'translateY(10px) scale(.92)' }, { opacity: 1, transform: 'none' }],
            { duration: 320, delay: Math.min(i, 12) * 18, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
        }
      });
      prev = toks;
      count.textContent = toks.length ? `${toks.length} token${toks.length === 1 ? '' : 's'}` : 'Type a line of code to see its tokens.';
    }
    input.addEventListener('input', render);
    render();
  }

  /* ---------- Copy email ---------- */
  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    const addr = copy.dataset.email;
    try { await navigator.clipboard.writeText(addr); copy.textContent = 'Copied'; }
    catch (e) { copy.textContent = addr; }
    setTimeout(() => { copy.textContent = 'Copy address'; }, 1800);
  });
})();
