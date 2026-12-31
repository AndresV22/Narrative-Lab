// Ejecutar tras npm run build. Solo se reemplazan datos en contextos de prueba efímeros.
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';

function obra(total, porCapitulo) {
  const base =
    'Al caer la tarde el puerto se cubrió de niebla y los marineros buscaron refugio detrás del antiguo faro'.split(
      ' '
    );
  const chapters = Array.from({ length: total / porCapitulo }, (_, i) => ({
    id: 'c' + i,
    order: i,
    title: 'Isla ' + i,
    scenes: [],
    content: Array.from(
      { length: porCapitulo / 100 },
      (_, j) =>
        '<p>' +
        Array.from({ length: 5 }, (_, k) =>
          [...base, 'ruta' + i + 'x' + j + 'x' + k + '.'].join(' ')
        ).join(' ') +
        '</p>'
    ).join(''),
  }));
  return { schemaVersion: 7, books: [{ id: 'b', name: 'Cartas de la costa', chapters }] };
}

async function auditar(browser, url, total, tamano) {
  const data = obra(total, tamano);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const out = { total, tamano, errores: [] };
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => out.errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') out.errores.push(m.text().slice(0, 150));
  });
  const click = (s) => page.locator(s).first().click();
  const wait = (s) => page.locator(s).first().waitFor();
  const frame = () =>
    page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
    );
  async function medir(nombre, accion) {
    await page.evaluate(() => {
      window.tareas = [];
    });
    const t = performance.now();
    await accion();
    await frame();
    out[nombre] = Math.round(performance.now() - t);
    const mayor = await page.evaluate(() => Math.max(0, ...(window.tareas || [])));
    if (mayor) (out.bloqueos ??= {})[nombre] = Math.round(mayor);
  }
  const ir = (v) => click('[data-nav=' + v + ']');
  const abrir = async () => {
    await click('[data-lib-open]');
    await wait('[data-open-ch=c0]');
  };
  const cap = async () => {
    await click('[data-open-ch=c0]');
    await click('[data-ch-text]');
    await wait('[data-ed-chapter] p');
  };
  try {
    await page.addInitScript(() => {
      window.tareas = [];
      new PerformanceObserver((list) =>
        window.tareas.push(...list.getEntries().map((e) => e.duration))
      ).observe({ type: 'longtask' });
    });
    await page.goto(url);
    const file = page.waitForEvent('filechooser');
    await click('[data-act=import-ws]');
    await (
      await file
    ).setFiles({
      name: 'ficticio.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
    await click('[data-imp=replace]');
    await medir('importar', async () => {
      await click('[data-cf-ok]');
      await wait('[data-lib-open]');
    });
    await medir('abrir', abrir);
    await medir('capitulo', cap);
    const texto = 'El viento cambia de rumbo.';
    await page.evaluate(() => {
      window.muestras = [];
      window.tareas = [];
      document.addEventListener(
        'input',
        (e) => {
          if (!e.target.isContentEditable) return;
          const t = performance.now();
          requestAnimationFrame(() => window.muestras.push(performance.now() - t));
        },
        true
      );
    });
    for (const modo of ['normal', 'hoja']) {
      if (modo === 'hoja') {
        await medir('paginar', async () => {
          await click('[data-page-mode-toggle]');
          await wait('.nl-page');
        });
        out.hojas = await page.locator('.nl-page').count();
      }
      await click('[data-ed-chapter] p');
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(650);
      await page.evaluate(() => {
        window.muestras = [];
        window.tareas = [];
      });
      await medir('escritura_' + modo, async () => {
        await page.keyboard.press('Enter');
        await page.keyboard.type(texto);
      });
      await page.waitForTimeout(900);
      out[modo] = await page.evaluate(() => {
        const a = window.muestras.sort((a, b) => a - b);
        return {
          n: a.length,
          p50: Math.round(a[Math.floor(a.length * 0.5)]),
          p95: Math.round(a[Math.ceil(a.length * 0.95) - 1]),
          largas: window.tareas.length,
          max: Math.round(Math.max(0, ...window.tareas)),
        };
      });
    }
    await medir('guardar', async () => {
      await page.keyboard.press('ControlOrMeta+s');
      await wait('[data-save-status][data-state=saved]');
    });
    await medir('recarga', async () => {
      await page.reload();
      await wait('[data-lib-open]');
    });
    await abrir();
    await click('[data-action=search]');
    const aguja = 'ruta' + (data.books[0].chapters.length - 1) + 'x' + (tamano / 100 - 1) + 'x4';
    await medir('buscar', async () => {
      await page.keyboard.type(aguja);
      await wait('[data-hit][data-id=c' + (data.books[0].chapters.length - 1) + ']');
    });
    out.extracto = (await page.locator('[data-hit]').first().textContent()).includes(aguja);
    await page.keyboard.press('Escape');
    await medir('lectura', async () => {
      await ir('reader');
      await wait('dialog nav button');
    });
    await click('dialog [aria-label=Cerrar]');
    await medir('analisis', () => ir('analysis'));
    await medir('continuidad', () => ir('continuity'));
    await medir('estilo', async () => {
      await ir('styleReview');
      await wait('[data-category]');
    });
    await medir('publicacion', async () => {
      await ir('publication');
      await wait('[data-publish]:enabled');
    });
    out.paginas = await page.locator('[data-page]').getAttribute('max');
    await click('[data-back]');
    const download = page.waitForEvent('download');
    await click('[data-act=export-ws]');
    const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'));
    const ch = saved.books[0].chapters;
    const original = data.books[0].chapters[0].content;
    const esperado = original + '<p>' + texto + '</p><p>' + texto + '</p>';
    const pos = [...esperado].findIndex((x, i) => x !== ch[0].content[i]);
    if (pos >= 0)
      out.diferencia = {
        pos,
        antes: esperado.slice(Math.max(0, pos - 18), pos + 40),
        despues: ch[0].content.slice(Math.max(0, pos - 18), pos + 40),
      };
    out.respaldo = {
      exacto: esperado === ch[0].content,
      version: saved.schemaVersion,
      capitulos: ch.length,
      intactos: data.books[0].chapters
        .slice(1)
        .every((c, i) => c.content === ch[i + 1]?.content && c.id === ch[i + 1]?.id),
      primero: ch[0].content.startsWith(data.books[0].chapters[0].content),
      frases: ch[0].content.split(texto).length - 1,
    };
  } catch (e) {
    out.fallo = e.message.slice(0, 240);
  } finally {
    console.log(JSON.stringify(out));
    await ctx.close();
  }
}
const server = await preview({ preview: { host: '127.0.0.1', port: 5196, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  console.log(browser.version(), process.platform, process.arch);
  for (const [n, c] of [
    [10000, 2500],
    [100000, 2500],
    [300000, 2500],
    [100000, 25000],
  ]) {
    if (process.argv[2] && Number(process.argv[2]) !== n) continue;
    await auditar(browser, server.resolvedUrls.local[0], n, c);
  }
} finally {
  await browser.close();
  server.httpServer.close();
}
