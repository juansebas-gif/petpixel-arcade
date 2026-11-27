(function () {
  'use strict';

  const STORAGE_KEY = 'petpixel_theme_preference';
  const THEMES = { DARK: 'dark', LIGHT: 'light' };
  const root = document.documentElement;

  function readPreference() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === THEMES.LIGHT
        ? THEMES.LIGHT
        : THEMES.DARK;
    } catch (error) {
      return THEMES.DARK;
    }
  }

  function applyTheme(theme, persist) {
    const nextTheme = theme === THEMES.LIGHT ? THEMES.LIGHT : THEMES.DARK;
    root.dataset.theme = nextTheme;

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, nextTheme);
      } catch (error) {
        // El tema sigue disponible durante esta página aunque el almacenamiento esté bloqueado.
      }
    }

    updateToggle(nextTheme);
    return nextTheme;
  }

  function updateToggle(theme) {
    const toggle = document.querySelector('[data-theme-toggle]');
    if (!toggle) return;

    const switchToLight = theme === THEMES.DARK;
    const actionLabel = switchToLight ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    const icon = toggle.querySelector('[data-theme-icon]');
    const label = toggle.querySelector('[data-theme-label]');

    toggle.setAttribute('aria-label', actionLabel);
    toggle.setAttribute('aria-pressed', String(theme === THEMES.LIGHT));
    toggle.setAttribute('title', actionLabel);
    if (icon) icon.textContent = switchToLight ? '☀️' : '🌙';
    if (label) label.textContent = actionLabel;
  }

  // Se aplica durante la carga del <head>, antes de que el navegador pinte la página.
  applyTheme(readPreference(), false);

  document.addEventListener('DOMContentLoaded', function () {
    updateToggle(root.dataset.theme);

    const toggle = document.querySelector('[data-theme-toggle]');
    if (toggle) {
      toggle.addEventListener('click', function () {
        const nextTheme = root.dataset.theme === THEMES.LIGHT ? THEMES.DARK : THEMES.LIGHT;
        applyTheme(nextTheme, true);
      });
    }
  });

  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY) {
      applyTheme(event.newValue === THEMES.LIGHT ? THEMES.LIGHT : THEMES.DARK, false);
    }
  });
})();
