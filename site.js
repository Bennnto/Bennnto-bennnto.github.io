/* Shared behaviour: smooth scrolling, rows rising into view, Toronto clock, email copy. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Smooth, inertial scrolling (Lenis, self-hosted). Native scrolling if it is missing or motion is reduced. */
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    window.lenis = lenis;
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const target = a.getAttribute('href') === '#top' ? 0 : document.querySelector(a.getAttribute('href'));
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.4 });
    });
  }

  /* Masked rise when an element enters the viewport */
  const rises = document.querySelectorAll('.rise');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    rises.forEach(r => io.observe(r));
  } else rises.forEach(r => r.classList.add('in'));

  /* Local time in Toronto */
  const clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' });
    const set = () => clocks.forEach(c => { c.textContent = 'Toronto ' + fmt.format(new Date()); });
    set(); setInterval(set, 15000);
  }

  /* Copy email */
  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; }
    catch (e) { copy.textContent = copy.dataset.email; }
    setTimeout(() => { copy.textContent = 'Copy address'; }, 1800);
  });
})();
