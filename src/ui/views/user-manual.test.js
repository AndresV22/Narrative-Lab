import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { showManual, topics } from './user-manual.js';

const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');

it('cada tema tiene índice, ficha propia y enlaces locales válidos', () => {
  const index = read('docs/features/README.md');
  const manual = read('USER_MANUAL.md');
  const links = [...index.matchAll(/^- \[(.+?)\]\((.+?)\)$/gm)];
  expect(links.map((link) => link[1])).toEqual(topics.map((topic) => topic.title));
  expect(new Set(topics.map((topic) => topic.title)).size).toBe(topics.length);
  for (const [i, [, title, path]] of links.entries()) {
    const file = resolve('docs/features', path);
    const feature = read(file);
    expect(feature).toContain('# ' + title + '\n');
    expect(feature).toContain(topics[i].body);
    const anchor = '#' + title.toLowerCase().replaceAll(' ', '-');
    expect(manual).toContain('[' + title + '](' + anchor + ')');
    expect(feature).toContain('USER_MANUAL.md' + anchor);
    for (const [, url] of feature.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g)) {
      if (!url.includes('://')) expect(existsSync(resolve(dirname(file), url)), url).toBe(true);
    }
  }
});

it('el índice abre todos los temas sin perder texto, pasos ni énfasis', () => {
  const main = document.createElement('main');
  showManual(main);
  const buttons = main.querySelectorAll('nav button');
  expect(buttons.length).toBeGreaterThan(0);
  buttons.forEach((button, n) => {
    button.click();
    const article = main.querySelector('article');
    const { title, body } = topics[n];
    expect(article.querySelector('h1').textContent).toBe(title);
    expect(article.querySelectorAll('li')).toHaveLength(body.match(/^(?:-|\d+\.) /gm)?.length || 0);
    expect(article.querySelectorAll('strong')).toHaveLength((body.split('**').length - 1) / 2);
    for (const line of body.split('\n').filter(Boolean)) {
      expect(article.textContent).toContain(line.replace(/^(?:-|\d+\.) /, '').replaceAll('**', ''));
    }
    article.querySelector('[data-index]').click();
  });
});
