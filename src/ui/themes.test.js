import { expect, it } from 'vitest';
import { themes, applyTheme } from './themes.js';

import { contrastRatio as ratio, cardInk } from './contrast.js';

it('elige tinta para tarjetas con fondo propio', () => {
  expect(cardInk('#334155')).toBe('255 255 255');
  expect(cardInk('#faf5ed')).toBe('0 0 0');
});

it.each(Object.keys(themes))('contraste de %s', (id) => {
  const t = themes[id];
  for (const surface of ['bg', 'surface', 'raised', 'page']) {
    for (const role of ['ink', 'muted', 'accent', 'danger', 'warning', 'success']) {
      expect(ratio(t[role], t[surface]), role + ' / ' + surface).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(t.control, t[surface]), 'control / ' + surface).toBeGreaterThanOrEqual(3);
  }
  for (const role of ['action', 'hover'])
    expect(ratio(t[role], '#ffffff')).toBeGreaterThanOrEqual(4.5);
});

it('ignora preferencias desconocidas', () => {
  applyTheme('desconocido');
  expect(document.documentElement.dataset.theme).toBe('grafito');
});
