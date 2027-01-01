import { readPreference, savePreference } from './appearance.js';
const key = 'nl_navigation';

export function groupNavigation(sidebar) {
  const nav = sidebar.querySelector('[data-sidebar-nav]');
  if (sidebar.classList.contains('nl-sidebar-collapsed')) return;
  const prefs = readPreference(key, {});
  const pinned = new Set(prefs.pinned || []);
  const closed = new Set(prefs.closed || []);
  const save = () => savePreference(key, { closed: [...closed], pinned: [...pinned] });
  const favorites = document.createElement('div');
  favorites.className = 'nl-pinned';
  nav.querySelector('[data-nav=bookHome]').after(favorites);
  const buttons = new Map();
  function update() {
    favorites.replaceChildren();
    for (const id of pinned) {
      const button = buttons.get(id);
      if (!button) continue;
      const copy = document.createElement('button');
      copy.className = 'nav-item flex items-center gap-2 px-3 w-full text-sm';
      copy.innerHTML = '<i class="fa-solid fa-star" aria-hidden="true"></i>';
      copy.append(button.title);
      copy.onclick = () => button.click();
      favorites.append(copy);
    }
  }
  for (const heading of nav.querySelectorAll('.sidebar-section-title')) {
    const name = heading.textContent;
    const group = document.createElement('details');
    group.className = 'nl-nav-group';
    const summary = document.createElement('summary');
    summary.textContent = name;
    group.append(summary);
    let item = heading.nextElementSibling;
    while (item && !item.matches('.sidebar-section-title')) {
      const next = item.nextElementSibling;
      const target = item;
      const id = target.dataset.nav;
      const row = document.createElement('div');
      row.className = 'nl-nav-row';
      row.append(item);
      if (id) {
        buttons.set(id, item);
        const pin = document.createElement('button');
        pin.className = 'nl-pin';
        pin.innerHTML = '<i class="fa-solid fa-thumbtack"></i>';
        function sync() {
          pin.title = (pinned.has(id) ? 'Desfijar ' : 'Fijar ') + target.title;
          pin.setAttribute('aria-label', pin.title);
          pin.setAttribute('aria-pressed', pinned.has(id));
        }
        pin.onclick = () => {
          if (pinned.has(id)) pinned.delete(id);
          else pinned.add(id);
          sync();
          save();
          update();
        };
        row.append(pin);
        sync();
      }
      group.append(row);
      item = next;
    }
    heading.replaceWith(group);
    group.open = !closed.has(name);
    summary.onclick = () => {
      if (group.open) closed.add(name);
      else closed.delete(name);
      save();
    };
  }
  update();
}
