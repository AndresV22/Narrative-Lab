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
      if (!buttons.has(id)) continue;
      const { button, pin } = buttons.get(id);
      const copy = document.createElement('button');
      copy.className = 'nav-item flex items-center gap-2 px-3 w-full text-sm';
      copy.innerHTML = '<i class="fa-solid fa-star" aria-hidden="true"></i>';
      copy.append(button.title);
      copy.onclick = () => button.click();
      const row = document.createElement('div');
      row.className = 'nl-nav-row';
      const remove = pin.cloneNode(true);
      remove.title = 'Quitar acceso a ' + button.title;
      remove.setAttribute('aria-label', remove.title);
      remove.onclick = () => {
        pin.click();
        nav.querySelector('[data-nav=bookHome]').focus({ preventScroll: true });
      };
      row.append(copy, remove);
      favorites.append(row);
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
        const pin = document.createElement('button');
        buttons.set(id, { button: item, pin });
        pin.className = 'nl-pin';
        pin.innerHTML = '<i class="fa-solid fa-thumbtack"></i>';
        function sync() {
          pin.title = (pinned.has(id) ? 'Desfijar ' : 'Fijar ') + target.title;
          pin.setAttribute('aria-label', pin.title);
          pin.setAttribute('aria-pressed', pinned.has(id));
        }
        pin.onclick = () => {
          const before = row.getBoundingClientRect().top;
          if (pinned.has(id)) pinned.delete(id);
          else pinned.add(id);
          sync();
          save();
          update();
          if (group.open && document.activeElement === pin)
            nav.scrollTop += row.getBoundingClientRect().top - before;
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
