export const themes = {
  lino: {
    label: 'Lino',
    scheme: 'light',
    description: 'Marfil y arcilla',
    bg: '#f1eae0',
    surface: '#faf5ed',
    raised: '#eae0d2',
    page: '#fffaf2',
    ink: '#342921',
    muted: '#604c3e',
    border: '#d7c9b7',
    control: '#8c755f',
    accent: '#87401f',
    action: '#914722',
    hover: '#743516',
    success: '#225c48',
    warning: '#734707',
    danger: '#9d302a',
  },
  grafito: {
    label: 'Grafito',
    scheme: 'dark',
    description: 'Carbón y miel',
    bg: '#171411',
    surface: '#211c18',
    raised: '#362c23',
    page: '#292724',
    ink: '#f3e9d9',
    muted: '#d5c8b8',
    border: '#49433b',
    control: '#958775',
    accent: '#f5c77d',
    action: '#8a5227',
    hover: '#77431c',
    success: '#9bd5b1',
    warning: '#f1cb82',
    danger: '#ffa69a',
  },
  brasas: {
    label: 'Brasas',
    scheme: 'dark',
    description: 'Burdeos y cobre',
    bg: '#201314',
    surface: '#2c191a',
    raised: '#402425',
    page: '#341e1d',
    ink: '#f6ddc8',
    muted: '#e3bda9',
    border: '#593334',
    control: '#ac7566',
    accent: '#ffad84',
    action: '#9e412e',
    hover: '#833527',
    success: '#c8d39c',
    warning: '#ffc080',
    danger: '#ff9e9b',
  },
  salvia: {
    label: 'Salvia',
    scheme: 'light',
    description: 'Olivo y pergamino',
    bg: '#e2e7da',
    surface: '#f0f2e7',
    raised: '#d7dfcf',
    page: '#faf9eb',
    ink: '#24352b',
    muted: '#405649',
    border: '#bdc9b7',
    control: '#6b816e',
    accent: '#2a5943',
    action: '#38634e',
    hover: '#244c38',
    success: '#24573b',
    warning: '#714608',
    danger: '#932b27',
  },
};

// La pestaña usa el mismo dibujo que la cabecera, con fondo propio para conservar el contraste.
export function updateFavicon() {
  const icon = document.querySelector('link[rel="icon"]');
  const logo = document.querySelector('.nl-logo svg')?.cloneNode(true);
  if (!icon || !logo) return;
  const theme = themes[document.documentElement.dataset.theme] ?? themes.grafito;
  // La pestaña pequeña no necesita el margen de recorte del icono instalable.
  logo.setAttribute('viewBox', '-3 -3 70 70');
  logo.style.setProperty('--paper', theme.surface);
  logo.style.setProperty('--accent', theme.accent);
  icon.href = 'data:image/svg+xml,' + encodeURIComponent(logo.outerHTML);
}

export function applyTheme(id) {
  const key = Object.hasOwn(themes, id) ? id : 'grafito';
  const theme = themes[key];
  const root = document.documentElement;
  root.dataset.theme = key;
  updateFavicon();
  document.dispatchEvent(new Event('nl-theme-change'));
  root.style.colorScheme = theme.scheme;
  for (const [role, hex] of Object.entries(theme)) {
    if (!hex.startsWith('#')) continue;
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map((channel) => parseInt(channel, 16));
    root.style.setProperty('--nl-' + role, rgb.join(' '));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bg);
  document.querySelectorAll('[data-theme-id]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeId === key));
  });
}

export function restoreTheme() {
  let id;
  try {
    id = localStorage.getItem('nl_theme');
  } catch {
    /* Preferencias no disponibles. */
  }
  applyTheme(id);
}

export function themeChoices() {
  return `<div class="theme-grid">${Object.entries(themes)
    .map(
      ([id, t]) => `
    <button type="button" data-theme-id="${id}" aria-pressed="${document.documentElement.dataset.theme === id}">
      <span class="theme-sample" aria-hidden="true" style="background:${t.bg};color:${t.ink}">
        <span style="background:${t.page};border-color:${t.accent}">Aa</span>
      </span>
      <span><strong>${t.label}</strong><small>${t.description}</small></span>
      <i class="fa-solid fa-check" aria-hidden="true"></i>
    </button>`
    )
    .join('')}</div>`;
}

export function bindThemes() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme-id]');
    if (!button) return;
    const id = button.dataset.themeId;
    applyTheme(id);
    try {
      localStorage.setItem('nl_theme', id);
    } catch {
      /* Solo durante esta sesión. */
    }
    button.closest('[popover]')?.hidePopover();
  });
  window.addEventListener('storage', (event) => {
    if (event.key === 'nl_theme' || event.key === null) restoreTheme();
  });
}
