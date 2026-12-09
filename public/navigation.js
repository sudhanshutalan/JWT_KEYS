/* global document, window */
(() => {
  const trigger = document.getElementById('navigation-toggle');
  const nav = document.getElementById('primary-navigation');
  if (!trigger || !nav) return;
  const mobile = window.matchMedia('(max-width: 47.999rem)');
  // Match DOM focus order to the mobile row followed by its expanded links.
  const bar = trigger.parentElement;
  const theme = bar.querySelector('label');
  function arrange() {
    close();
    if (mobile.matches) bar.append(nav);
    else bar.insertBefore(nav, theme);
  }
  arrange();
  trigger.hidden = false;

  function close() {
    trigger.setAttribute('aria-expanded', 'false');
    for (const group of nav.querySelectorAll('details[open]')) group.open = false;
  }
  trigger.addEventListener('click', () => {
    if (trigger.getAttribute('aria-expanded') === 'true') close();
    else trigger.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !trigger.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const group = nav.querySelector('details[open]');
    if (group) {
      group.open = false;
      group.querySelector('summary').focus();
    } else if (mobile.matches && trigger.getAttribute('aria-expanded') === 'true') {
      close();
      trigger.focus();
    }
  });
  mobile.addEventListener('change', arrange);
})();
