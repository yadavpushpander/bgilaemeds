/*
 * Header data from a spreadsheet (/nav/nav-data.json) instead of the rich-text nav page.
 *
 * One row per item; columns: type, menu, tab, column, group, list, label, link, image, style
 *   brand         label, link, image                 logo
 *   menu          label                              top-level dropdown (order = sheet order)
 *   tab           menu, label                        tab inside a dropdown (optional)
 *   group         menu, [tab], column, label, [link], [image]   icon-headed group
 *   link          menu, [tab], column, group, list, label, link, [style=bold]
 *   tool-link     label, link, image                 header icon that navigates
 *   tool-popup    label, image                       header icon that opens a popup
 *   popup-item    menu (= tool-popup label), label, [link], [image]
 *   drawer-toggle label, image                       icon that opens the side menu
 *   drawer-group  label                              side menu heading
 *   drawer-link   group, label, link
 *   drawer-app    label, link, image                 app store badges
 *
 * The rows are turned into the same fragment structure the header block decorates,
 * so header.js works the same with the sheet or the nav page.
 */

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') node.setAttribute(k, v);
  });
  children.forEach((c) => {
    if (c === null || c === undefined || c === '') return;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return node;
}

function image(src, alt = '') {
  return src ? el('img', { src, alt, loading: 'lazy' }) : null;
}

function linkOrText(label, href, inner) {
  return href ? el('a', { href }, inner || label) : (inner || label);
}

const val = (row, key) => String(row[key] ?? '').trim();
const ordered = (rows, key) => [...new Set(rows.map((r) => val(r, key)).filter(Boolean))];

function buildGroups(menuRows, menu, tab) {
  const groups = menuRows.filter((r) => val(r, 'type') === 'group' && val(r, 'tab') === tab);
  const links = menuRows.filter((r) => val(r, 'type') === 'link' && val(r, 'tab') === tab);
  const columns = ordered(groups, 'column');
  return columns.map((col) => el('ul', {}, ...groups.filter((g) => val(g, 'column') === col).map((g) => {
    const label = val(g, 'label');
    const li = el('li', {}, image(val(g, 'image')), linkOrText(label, val(g, 'link')));
    const groupLinks = links.filter((l) => val(l, 'column') === col && val(l, 'group') === label);
    ordered(groupLinks, 'list').forEach((list) => {
      li.append(el('ul', {}, ...groupLinks.filter((l) => val(l, 'list') === list).map((l) => {
        const text = val(l, 'style') === 'bold' ? el('strong', {}, val(l, 'label')) : val(l, 'label');
        return el('li', {}, linkOrText(val(l, 'label'), val(l, 'link'), text));
      })));
    });
    return li;
  })));
}

/**
 * Converts sheet rows into a nav fragment.
 * @param {object[]} rows sheet rows
 * @returns {HTMLElement} fragment root with one <div> per section
 */
export function sheetToFragment(rows) {
  const root = document.createElement('div');
  const of = (type) => rows.filter((r) => val(r, 'type') === type);

  // brand
  const brand = of('brand')[0];
  root.append(el('div', {}, el('p', {}, brand
    ? linkOrText(val(brand, 'label'), val(brand, 'link') || '/', image(val(brand, 'image'), val(brand, 'label')) || val(brand, 'label'))
    : '')));

  // dropdown menus
  of('menu').forEach((m) => {
    const menu = val(m, 'label');
    const menuRows = rows.filter((r) => val(r, 'menu') === menu);
    const section = el('div', {}, el('h2', {}, menu));
    const tabs = menuRows.filter((r) => val(r, 'type') === 'tab').map((t) => val(t, 'label'));
    if (tabs.length) {
      section.append(el('ul', {}, ...tabs.map((tab) => el('li', {}, el('a', { href: '#' }, tab), ...buildGroups(menuRows, menu, tab)))));
    } else {
      section.append(...buildGroups(menuRows, menu, ''));
    }
    root.append(section);
  });

  // header icons
  const toolTypes = ['tool-link', 'tool-popup', 'drawer-toggle'];
  const tools = rows.filter((r) => toolTypes.includes(val(r, 'type')));
  if (tools.length) {
    const ul = el('ul');
    tools.forEach((t) => {
      const type = val(t, 'type');
      const icon = image(val(t, 'image'), val(t, 'label'));
      if (type === 'tool-link') {
        ul.append(el('li', {}, el('a', { href: val(t, 'link') }, icon)));
      } else if (type === 'tool-popup') {
        const items = rows.filter((r) => val(r, 'type') === 'popup-item' && val(r, 'menu') === val(t, 'label'));
        ul.append(el('li', {}, icon, el('ul', {}, ...items.map((i) => {
          if (val(i, 'link')) return el('li', {}, el('a', { href: val(i, 'link') }, val(i, 'label')));
          if (val(i, 'image')) return el('li', {}, image(val(i, 'image'), ''));
          return el('li', {}, val(i, 'label'));
        }))));
      } else {
        ul.append(el('li', {}, icon));
      }
    });
    root.append(el('div', {}, ul));
  }

  // side menu
  const drawer = el('div');
  of('drawer-group').forEach((g) => {
    const label = val(g, 'label');
    drawer.append(el('h2', {}, label), el('ul', {}, ...of('drawer-link')
      .filter((l) => val(l, 'group') === label)
      .map((l) => el('li', {}, el('a', { href: val(l, 'link') }, val(l, 'label'))))));
  });
  const apps = of('drawer-app');
  if (apps.length) {
    const p = el('p');
    apps.forEach((a, i) => {
      if (i) p.append(' ');
      p.append(el('a', { href: val(a, 'link') }, image(val(a, 'image'), val(a, 'label'))));
    });
    drawer.append(p);
  }
  root.append(drawer);
  return root;
}

/**
 * Fetches the header sheet: /content/nav/nav-data.json locally,
 * /nav/nav-data.json on Edge Delivery.
 * @returns {Promise<object[]|null>} rows, or null when no sheet is published
 */
export async function fetchNavSheet() {
  let resp = await fetch('/content/nav/nav-data.json');
  if (!resp.ok) resp = await fetch('/nav/nav-data.json');
  if (!resp.ok) return null;
  try {
    const json = await resp.json();
    const rows = json.data || json.default?.data || [];
    return rows.length ? rows : null;
  } catch (e) {
    return null;
  }
}
