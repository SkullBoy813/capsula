import { THEME_COLORS } from '../../shared/catalog.js';

const HEX = /^#[0-9a-f]{6}$/i;

/** Aplica as cores da marca como variáveis CSS (vazio = volta ao padrão). */
export function applyTheme(theme = {}) {
  const root = document.documentElement;
  for (const color of THEME_COLORS) {
    const value = theme?.[color.id];
    if (typeof value === 'string' && HEX.test(value)) {
      root.style.setProperty(color.cssVar, value);
    } else {
      root.style.removeProperty(color.cssVar);
    }
  }
}
