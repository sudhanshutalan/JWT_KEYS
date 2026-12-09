/* global window, document */
(() => {
  const key = 'jwtkeys.theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const valid = value => ['system', 'light', 'dark'].includes(value);
  let preference = 'light';
  try {
    const stored = window.localStorage.getItem(key);
    if (valid(stored)) preference = stored;
  } catch {
    // Storage is optional; the current document still supports all three modes.
  }

  function applyTheme() {
    document.documentElement.dataset.theme = preference === 'system'
      ? (system.matches ? 'dark' : 'light')
      : preference;
  }

  applyTheme();
  system.addEventListener('change', () => {
    if (preference === 'system') applyTheme();
  });

  document.addEventListener('DOMContentLoaded', () => {
    const control = document.querySelector('#theme-preference');
    if (!control) return;
    control.value = preference;
    control.closest('label').hidden = false;
    control.addEventListener('change', () => {
      if (!valid(control.value)) return;
      preference = control.value;
      applyTheme();
      try {
        window.localStorage.setItem(key, preference);
      } catch {
        // Keep the explicit choice in memory when persistence is unavailable.
      }
    });
  }, { once: true });
})();
