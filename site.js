/* Shared behaviour: the invert switch (remembered across pages) and email copy. */
(function () {
  const root = document.documentElement;
  const KEY = 'bv-inverted';
  try { if (localStorage.getItem(KEY) === '1') root.classList.add('inverted'); } catch (e) {}
  const btn = document.getElementById('invert');
  if (btn) {
    const label = () => { btn.setAttribute('aria-pressed', root.classList.contains('inverted')); };
    label();
    btn.addEventListener('click', () => {
      root.classList.toggle('inverted');
      try { localStorage.setItem(KEY, root.classList.contains('inverted') ? '1' : '0'); } catch (e) {}
      label();
    });
  }

  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; }
    catch (e) { copy.textContent = copy.dataset.email; }
    setTimeout(() => { copy.textContent = 'Copy address'; }, 1800);
  });
})();
