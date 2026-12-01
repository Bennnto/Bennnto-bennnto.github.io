/* Shared behaviour: the light/dark toggle (remembered across pages) and email copy. */
(function () {
  const root = document.documentElement;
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

  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; }
    catch (e) { copy.textContent = copy.dataset.email; }
    setTimeout(() => { copy.textContent = 'Copy address'; }, 1800);
  });
})();
