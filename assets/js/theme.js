(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  const meta = document.getElementById('theme-color');
  const media = window.matchMedia('(prefers-color-scheme: light)');
  const KEY = 'theme';
  const COLORS = { dark: '#0a0b0d', light: '#fafaf9' };

  const stored = () => {
    try {
      const value = localStorage.getItem(KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (error) {
      return null;
    }
  };

  const apply = (theme) => {
    root.dataset.theme = theme;
    if (meta) meta.setAttribute('content', COLORS[theme]);
    if (toggle) {
      const label = toggle.dataset[theme === 'dark' ? 'labelToLight' : 'labelToDark'] || '';
      toggle.setAttribute('aria-label', label);
      toggle.setAttribute('title', label);
    }
  };

  apply(stored() || (media.matches ? 'light' : 'dark'));

  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, next);
      } catch (error) {
        /* private mode: the choice just won't persist */
      }
      apply(next);
    });
  }

  media.addEventListener('change', (event) => {
    if (!stored()) apply(event.matches ? 'light' : 'dark');
  });
})();
