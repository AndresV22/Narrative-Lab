/**
 * Plantilla del layout principal — Narrative Lab
 */

import logo from '/pwa-icon.svg?raw';
import { themeChoices } from '../themes.js';

export function shellMarkup() {
  return `
    <header class="shrink-0 border-b border-nl-border bg-nl-surface/95 backdrop-blur z-20">
      <div class="flex items-center gap-4 px-4 py-3 max-w-[100vw]">
        <div class="flex items-center gap-2 min-w-0">
          <span class="nl-logo">${logo}</span>
          <span aria-hidden="true" class="nl-brand text-lg font-semibold tracking-tight text-white truncate">Rinconcito narrativo</span>
        </div>
        <div class="flex-1 flex justify-center min-w-0">
          <button type="button" data-action="search" class="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-nl-border bg-nl-raised text-sm text-nl-muted hover:text-slate-200 max-w-md w-full justify-start" aria-label="Abrir búsqueda global">
            <i class="fa-solid fa-magnifying-glass text-sm opacity-80" aria-hidden="true"></i>
            <span>Buscar en todo…</span>
          </button>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button popovertarget="theme-picker" aria-label="Cambiar tema" title="Cambiar tema" class="nl-command-key"><i class="fa-solid fa-palette" aria-hidden="true"></i></button>
          <section popover id="theme-picker" aria-label="Apariencia">
            <h2 class="text-2xl font-serif mb-3">Apariencia</h2>
            ${themeChoices()}
          </section>
          <button data-commands title="Acciones rápidas (Ctrl/⌘ K)" class="nl-command-key" aria-label="Acciones rápidas"><i class="fa-solid fa-bolt"></i> <kbd>⌘ K</kbd></button>
          <button data-save-status title="Guardar cambios (Ctrl/⌘ S)" class="text-xs tabular-nums" aria-live="polite">Al día</button>
          <button type="button" data-action="app-settings" class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-nl-border text-slate-300 hover:bg-nl-raised" title="Ajustes" aria-label="Ajustes">
            <i class="fa-solid fa-gear text-sm" aria-hidden="true"></i>
          </button>
          <button type="button" data-action="author-profile" class="px-2 py-1.5 rounded-lg border border-nl-border text-xs text-slate-300 hover:bg-nl-raised" title="Perfil de autor">Autor</button>
          <div data-header-book-only class="hidden lg:flex items-center gap-2">
            <button type="button" data-action="save-snapshot" class="inline-flex px-2 py-1.5 rounded-lg border border-nl-border text-xs text-slate-300 hover:bg-nl-raised disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none" title="Guardar snapshot del libro actual" aria-label="Guardar snapshot"><i class="fa-solid fa-camera" aria-hidden="true"></i><span>Guardar snapshot</span></button>
            <button type="button" data-action="toggle-right" class="inline-flex px-2 py-1.5 rounded-lg border border-nl-border text-xs text-slate-300 hover:bg-nl-raised" title="Mostrar u ocultar panel de progreso" aria-label="Panel de progreso"><i class="fa-solid fa-chart-line" aria-hidden="true"></i><span>Panel de progreso</span></button>
          </div>
        </div>
      </div>
    </header>
    <div data-save-error hidden role="alert" class="bg-red-950 text-red-100 px-4 py-2 text-sm">
      <span></span> <button class="underline mx-2" data-retry>Reintentar</button>
      <button data-save-backup class="underline">Descargar respaldo JSON</button>
    </div>
    <div class="flex flex-1 min-h-0" data-workspace>
      <aside data-sidebar class="w-64 shrink-0 border-r border-nl-border bg-nl-surface flex flex-col nl-scroll overflow-y-auto transition-[width] duration-200 ease-out" aria-label="Navegación del libro"></aside>
      <div class="nl-center">
        <nav data-desk-bar hidden aria-label="Espacio de trabajo">
          <button data-show-nav hidden title="Mostrar navegación" aria-label="Mostrar navegación"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
          <div data-tabs class="nl-scroll"></div>
          <button data-open-document aria-label="Abrir en pestaña" title="Abrir en pestaña"><i class="fa-solid fa-plus" aria-hidden="true"></i> Abrir</button>
          <button data-split aria-label="Vista dividida" aria-pressed="false" title="Consultar otro documento en paralelo"><i class="fa-solid fa-table-columns" aria-hidden="true"></i> <span>Vista dividida</span></button>
          <button data-layout aria-label="Paneles" title="Paneles"><i class="fa-solid fa-sliders" aria-hidden="true"></i> <span>Paneles</span></button>
        </nav>
        <main data-main class="flex-1 min-w-0 flex flex-col bg-nl-bg nl-scroll overflow-y-auto" role="main" aria-label="Editor y vistas"></main>
      </div>
      <aside data-reference hidden aria-label="Consulta en paralelo">
        <div><h2>Consulta</h2>
          <button data-choose-reference title="Cambiar documento">Cambiar</button>
          <button data-close-reference aria-label="Cerrar consulta">×</button>
        </div>
        <article tabindex="0" aria-label="Documento de consulta" class="nl-scroll"></article>
        <button data-edit-reference></button>
      </aside>
      <aside data-right class="nl-right-panel shrink-0 flex flex-col bg-nl-surface nl-scroll transition-[width] duration-200 ease-out w-0 min-w-0 overflow-hidden border-l-0" aria-label="Panel de información"></aside>
    </div>
    <div data-modal-host></div>
  `;
}
