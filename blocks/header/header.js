/*
 * Header block
 * Builds the site header from the nav-data sheet, falling back to
 * the rich-text nav fragment (content/nav.plain.html) when no sheet is published.
 *
 * Fragment contract (top-level sections, in order):
 *  1. brand: logo link
 *  2..n. menus: <h2>label</h2> followed by either
 *        - one <ul> of tabs (<li><a href="#">Tab</a><ul>column</ul>...</li>), or
 *        - one or more <ul> columns of groups
 *        A group is <li>[icon] title-link-or-text [<ul>links</ul>...]</li>
 *  tools: a section without heading holding a <ul> of icon items
 *        - <li><a><img></a></li>               icon link
 *        - <li><img><ul>...</ul></li>          icon that opens a popup
 *        - <li><img></li>                       icon that opens the side drawer
 *  drawer (last section): <h2> group labels + <ul> links, <p> app badges
 */

import { getMetadata } from '../../scripts/aem.js';
import normalizeFragmentMarkup, { appendBrandLogo } from '../../scripts/fragment-markup.js';
// wishlist: adds a plan picked before signing in
import '../../scripts/wishlist.js';
import {
  dashboardUrl, getSession, isSignInLink, logout,
} from '../../scripts/session.js';
import bindSearch from './site-search.js';

const isDesktop = window.matchMedia('(width >= 1200px)');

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

function sheetElement(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    // an empty alt is kept: it marks a decorative image (dropping it leaves the image unnamed)
    if (v !== undefined && v !== null && (v !== '' || k === 'alt')) node.setAttribute(k, v);
  });
  children.forEach((c) => {
    if (c === null || c === undefined || c === '') return;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return node;
}

function image(src, alt = '') {
  return src ? sheetElement('img', { src, alt, loading: 'lazy' }) : null;
}

function linkOrText(label, href, inner) {
  return href ? sheetElement('a', { href }, inner || label) : (inner || label);
}

const val = (row, key) => String(row[key] ?? '').trim();
const ordered = (rows, key) => [...new Set(rows.map((r) => val(r, key)).filter(Boolean))];

function buildGroups(menuRows, tab) {
  const groups = menuRows.filter((r) => val(r, 'type') === 'group' && val(r, 'tab') === tab);
  const links = menuRows.filter((r) => val(r, 'type') === 'link' && val(r, 'tab') === tab);
  const columns = ordered(groups, 'column');
  return columns.map((col) => sheetElement('ul', {}, ...groups.filter((g) => val(g, 'column') === col).map((g) => {
    const label = val(g, 'label');
    const li = sheetElement('li', {}, image(val(g, 'image')), linkOrText(label, val(g, 'link')));
    const groupLinks = links.filter((l) => val(l, 'column') === col && val(l, 'group') === label);
    ordered(groupLinks, 'list').forEach((list) => {
      li.append(sheetElement('ul', {}, ...groupLinks.filter((l) => val(l, 'list') === list).map((l) => {
        const text = val(l, 'style') === 'bold' ? sheetElement('strong', {}, val(l, 'label')) : val(l, 'label');
        return sheetElement('li', {}, linkOrText(val(l, 'label'), val(l, 'link'), text));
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
function sheetToFragment(rows) {
  const root = document.createElement('div');
  const of = (type) => rows.filter((r) => val(r, 'type') === type);

  // brand
  const brand = of('brand')[0];
  root.append(sheetElement('div', {}, sheetElement('p', {}, brand
    ? linkOrText(val(brand, 'label'), val(brand, 'link') || '/', image(val(brand, 'image'), val(brand, 'label')) || val(brand, 'label'))
    : '')));

  // dropdown menus
  of('menu').forEach((m) => {
    const menu = val(m, 'label');
    const menuRows = rows.filter((r) => val(r, 'menu') === menu);
    const section = sheetElement('div', {}, sheetElement('h2', {}, menu));
    const tabs = menuRows.filter((r) => val(r, 'type') === 'tab').map((t) => val(t, 'label'));
    if (tabs.length) {
      section.append(sheetElement('ul', {}, ...tabs.map((tab) => sheetElement('li', {}, sheetElement('a', { href: '#' }, tab), ...buildGroups(menuRows, tab)))));
    } else {
      section.append(...buildGroups(menuRows, ''));
    }
    root.append(section);
  });

  // header icons
  const toolTypes = ['tool-link', 'tool-popup', 'drawer-toggle'];
  const tools = rows.filter((r) => toolTypes.includes(val(r, 'type')));
  if (tools.length) {
    const ul = sheetElement('ul');
    tools.forEach((t) => {
      const type = val(t, 'type');
      const icon = image(val(t, 'image'), val(t, 'label'));
      if (type === 'tool-link') {
        ul.append(sheetElement('li', {}, sheetElement('a', { href: val(t, 'link') }, icon)));
      } else if (type === 'tool-popup') {
        const items = rows.filter((r) => val(r, 'type') === 'popup-item' && val(r, 'menu') === val(t, 'label'));
        ul.append(sheetElement('li', {}, icon, sheetElement('ul', {}, ...items.map((i) => {
          if (val(i, 'link')) return sheetElement('li', {}, sheetElement('a', { href: val(i, 'link') }, val(i, 'label')));
          // a row with both a label and an image (English + translate icon) is still a text choice
          if (val(i, 'image') && !val(i, 'label')) return sheetElement('li', {}, image(val(i, 'image'), ''));
          return sheetElement('li', {}, val(i, 'label'));
        }))));
      } else {
        ul.append(sheetElement('li', {}, icon));
      }
    });
    root.append(sheetElement('div', {}, ul));
  }

  // side menu
  const drawer = sheetElement('div');
  of('drawer-group').forEach((g) => {
    const label = val(g, 'label');
    drawer.append(sheetElement('h2', {}, label), sheetElement('ul', {}, ...of('drawer-link')
      .filter((l) => val(l, 'group') === label)
      .map((l) => sheetElement('li', {}, sheetElement('a', { href: val(l, 'link') }, val(l, 'label'))))));
  });
  const apps = of('drawer-app');
  if (apps.length) {
    const p = sheetElement('p');
    apps.forEach((a, i) => {
      if (i) p.append(' ');
      p.append(sheetElement('a', { href: val(a, 'link') }, image(val(a, 'image'), val(a, 'label'))));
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
async function fetchNavSheet() {
  const resp = await fetch('/nav/nav-data.json');
  if (!resp.ok) return null;
  try {
    const json = await resp.json();
    const rows = json.data || json.default?.data || [];
    return rows.length ? rows : null;
  } catch (e) {
    return null;
  }
}

async function fetchNav() {
  // metadata-independent: /content first (local preview), then root (DA/EDS)
  let url = '/nav.plain.html';
  let resp = await fetch('/nav.plain.html');
  if (!resp.ok) {
    url = '/nav.plain.html';
    resp = await fetch('/nav.plain.html');
  }
  if (!resp.ok) return null;
  const tpl = document.createElement('div');
  tpl.innerHTML = await resp.text();
  normalizeFragmentMarkup(tpl);
  const base = new URL(url, window.location.href);
  tpl.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
  });
  return tpl;
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.forEach((c) => c && node.append(c));
  return node;
}

function childrenOfType(parent, tag) {
  return [...parent.children].filter((c) => c.tagName === tag.toUpperCase());
}

function headerState(header) {
  return {
    closeAll(except) {
      header.querySelectorAll('[aria-expanded="true"]').forEach((btn) => {
        if (btn !== except && !btn.classList.contains('nav-drawer-toggle')) btn.setAttribute('aria-expanded', 'false');
      });
    },
  };
}

/* ---------- menus ---------- */

function buildGroup(li) {
  const group = el('div', 'nav-group');
  const title = el('div', 'nav-group-title');
  const lists = [];
  [...li.childNodes].forEach((n) => {
    if (n.nodeType === Node.ELEMENT_NODE && n.tagName === 'UL') lists.push(n);
    else if (n.nodeType === Node.ELEMENT_NODE && n.tagName === 'IMG') title.append(n);
    else if (n.nodeType === Node.ELEMENT_NODE && n.tagName === 'A') {
      n.classList.add('nav-group-label');
      title.append(n);
    } else if (n.textContent.trim()) {
      title.append(el('span', 'nav-group-label', document.createTextNode(n.textContent.trim())));
    }
  });
  group.append(title);
  lists.forEach((ul) => {
    ul.className = 'nav-group-list';
    group.append(ul);
  });
  return group;
}

function buildColumns(uls) {
  const grid = el('div', 'nav-columns');
  uls.forEach((ul) => {
    const col = el('div', 'nav-column');
    childrenOfType(ul, 'li').forEach((li) => col.append(buildGroup(li)));
    grid.append(col);
  });
  return grid;
}

function buildPanel(section, id) {
  const panel = el('div', 'nav-panel');
  panel.id = id;
  const uls = childrenOfType(section, 'ul');
  const tabItems = uls.length === 1
    ? childrenOfType(uls[0], 'li').filter((li) => li.firstElementChild?.matches('a[href="#"]'))
    : [];

  if (tabItems.length) {
    const tabRow = el('div', 'nav-panel-tabs');
    tabRow.setAttribute('role', 'tablist');
    const panes = el('div', 'nav-panel-panes');
    tabItems.forEach((li, i) => {
      const label = li.firstElementChild.textContent.trim();
      const tab = el('button', 'nav-tab', document.createTextNode(label));
      tab.type = 'button';
      tab.id = `${id}-tab-${i}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      tab.setAttribute('aria-controls', `${id}-pane-${i}`);
      const pane = buildColumns(childrenOfType(li, 'ul'));
      pane.id = `${id}-pane-${i}`;
      pane.setAttribute('role', 'tabpanel');
      pane.setAttribute('aria-labelledby', tab.id);
      pane.hidden = i !== 0;
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        tabRow.querySelectorAll('.nav-tab').forEach((t) => t.setAttribute('aria-selected', t === tab ? 'true' : 'false'));
        panes.querySelectorAll('.nav-columns').forEach((p) => { p.hidden = p !== pane; });
      });
      tabRow.append(tab);
      panes.append(pane);
    });
    panel.append(tabRow, panes);
    panel.classList.add('nav-panel-tabbed');
  } else {
    panel.append(buildColumns(uls));
  }
  return panel;
}

function buildMenus(menuSections, state) {
  const list = el('ul', 'nav-sections');
  menuSections.forEach((section, i) => {
    const label = section.querySelector('h2').textContent.trim();
    const li = el('li', 'nav-drop');
    const trigger = el('button', 'nav-drop-trigger', el('span', '', document.createTextNode(label)));
    trigger.type = 'button';
    trigger.setAttribute('aria-expanded', 'false');
    const panel = buildPanel(section, `nav-panel-${i}`);
    trigger.setAttribute('aria-controls', panel.id);
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = trigger.getAttribute('aria-expanded') === 'true';
      state.closeAll(trigger);
      trigger.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    panel.addEventListener('click', (e) => e.stopPropagation());
    li.append(trigger, panel);
    list.append(li);
  });
  return list;
}

/* ---------- tools ---------- */

function buildSearchPopup(nested, trigger) {
  const placeholder = nested?.textContent.trim() || 'Search the site';
  const form = el('form', 'nav-search-form');
  form.setAttribute('role', 'search');
  const input = el('input');
  input.type = 'search';
  input.name = 'q';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);
  const close = el('button', 'nav-search-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close search');
  close.addEventListener('click', () => {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  });
  // Enter searches, as on live; the submit button is for assistive technology
  const submit = el('button', 'nav-search-submit', document.createTextNode('Search'));
  submit.type = 'submit';
  form.append(input, submit, close);
  const results = el('div', 'nav-search-results');
  results.setAttribute('aria-live', 'polite');
  bindSearch(form, input, results);
  return el('div', '', form, results);
}

const languagePaths = new Map([
  ['English', 'health-insurance-plans-new'],
  ['हिंदी', 'hindi/health-insurance-plans.html'],
  ['मराठी', 'marathi/health-insurance-plans.html'],
  ['தமிழ்', 'tamil/health-insurance-plans.html'],
  ['ગુજરાતી', 'gujarati/health-insurance-plans.html'],
  ['తెలుగు', 'telugu/health-insurance-plans.html'],
  ['বাংলা', 'bengali/health-insurance-plans.html'],
  ['മലയാള', 'malayalam/health-insurance-plans.html'],
]);

function buildChoicePopup(nested) {
  const list = el('ul', 'nav-choice-list');
  childrenOfType(nested, 'li').forEach((li, i) => {
    const label = li.textContent.trim();
    const opt = el('button', 'nav-choice', el('span', '', document.createTextNode(label)), el('i'));
    opt.type = 'button';
    opt.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    opt.addEventListener('click', () => {
      const path = languagePaths.get(label);
      if (path) {
        const domain = getMetadata('bajaj-domain').trim() || 'https://www.bajajgeneralinsurance.com/';
        window.location.assign(new URL(`/${path}`, domain).href);
        return;
      }
      list.querySelectorAll('.nav-choice').forEach((o) => o.setAttribute('aria-pressed', o === opt ? 'true' : 'false'));
    });
    list.append(el('li', '', opt));
  });
  return list;
}

function buildCardPopup(nested) {
  const card = el('div', 'nav-card');
  childrenOfType(nested, 'li').forEach((li) => {
    const link = li.querySelector('a');
    const img = li.querySelector('img');
    if (link) {
      link.classList.add('nav-card-button');
      card.append(link);
    } else if (img) card.append(img);
    else card.append(el('p', '', document.createTextNode(li.textContent.trim())));
  });
  return card;
}

function buildTools(section, state, openDrawer) {
  const tools = el('ul', 'nav-tools');
  const ul = section.querySelector('ul');
  if (!ul) return tools;
  childrenOfType(ul, 'li').forEach((li, i) => {
    const item = el('li', 'nav-tool');
    const directLink = childrenOfType(li, 'a')[0];
    const img = childrenOfType(li, 'img')[0] || directLink?.querySelector('img');
    const nested = childrenOfType(li, 'ul')[0];
    const label = img?.alt || directLink?.textContent.trim() || '';
    const isSearch = /search/i.test(`${label} ${img?.src || ''} ${directLink?.getAttribute('href') || ''}`);
    if (!isSearch && directLink) {
      const icon = directLink.querySelector('img');
      if (icon) directLink.setAttribute('aria-label', icon.alt);
      directLink.classList.add('nav-tool-button');
      item.append(directLink);
    } else if (img || isSearch) {
      const btn = el('button', 'nav-tool-button', img || document.createTextNode(label));
      btn.type = 'button';
      btn.setAttribute('aria-label', label);
      if (img) img.alt = '';
      item.append(btn);
      if (nested || isSearch) {
        const popup = el('div', 'nav-popup');
        popup.id = `nav-popup-${i}`;
        const nestedItems = nested ? childrenOfType(nested, 'li') : [];
        const plainText = nestedItems.every((n) => !n.querySelector('a, img'));
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', popup.id);
        item.append(popup);
        if (isSearch) {
          popup.classList.add('nav-popup-search');
          popup.append(buildSearchPopup(nested, btn));
        } else if (plainText && nestedItems.length > 2) {
          popup.classList.add('nav-popup-choices');
          popup.append(buildChoicePopup(nested));
        } else {
          popup.classList.add('nav-popup-card');
          popup.append(buildCardPopup(nested));
        }
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = btn.getAttribute('aria-expanded') === 'true';
          state.closeAll(btn);
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          if (!open && isSearch) popup.querySelector('input')?.focus();
        });
        popup.addEventListener('click', (e) => e.stopPropagation());
        if (isSearch) item.classList.add('nav-tool-search');
      } else {
        btn.classList.add('nav-drawer-toggle');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'nav-drawer');
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.closeAll(btn);
          openDrawer(btn);
        });
      }
    }
    tools.append(item);
  });
  return tools;
}

/* ---------- drawer ---------- */

function buildDrawer(section) {
  const backdrop = el('div', 'nav-drawer-backdrop');
  const drawer = el('aside', 'nav-drawer');
  drawer.id = 'nav-drawer';
  drawer.setAttribute('aria-label', 'Site menu');
  const close = el('button', 'nav-drawer-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close menu');
  drawer.append(close);
  // mobile-only slot: the main menus are moved in here below desktop width
  drawer.append(el('div', 'nav-drawer-menus'));
  let group;
  [...section.children].forEach((child) => {
    if (child.tagName === 'H2') {
      group = el('div', 'nav-drawer-group', el('p', 'nav-drawer-label', document.createTextNode(child.textContent.trim())));
      drawer.append(group);
    } else if (child.tagName === 'UL' && group) {
      child.className = 'nav-drawer-links';
      group.append(child);
    } else if (child.tagName === 'P' && child.querySelector('img')) {
      child.className = 'nav-drawer-apps';
      drawer.append(child);
    }
  });
  backdrop.append(drawer);
  return { backdrop, drawer, close };
}

/* ---------- logged-in state ---------- */

/**
 * For logged-in visitors the authored sign-in links change, as on live: the user icon opens
 * My Profile (dashboard), the notifications popup stops asking to sign in, and the menu's
 * "Sign in" becomes a greeting with "Log out". Guests keep the authored sign-in links.
 */
function applySession(block) {
  const session = getSession();
  if (!session) return;
  const profileLabel = session.name ? `My profile: ${session.name}` : 'My profile';
  block.querySelectorAll('a[href]').forEach((link) => {
    if (!isSignInLink(link)) return;
    if (link.matches('.nav-tool-button')) {
      link.href = dashboardUrl;
      link.setAttribute('aria-label', profileLabel);
      link.title = profileLabel;
      return;
    }
    const card = link.closest('.nav-card');
    if (card) {
      card.querySelectorAll('p').forEach((p) => p.remove());
      link.replaceWith(el('p', 'nav-card-empty', document.createTextNode('You have no new notifications.')));
      return;
    }
    const item = link.closest('li');
    if (link.closest('.nav-drawer-links') && item) {
      const logoutButton = el('button', 'nav-drawer-logout', document.createTextNode('Log out'));
      logoutButton.type = 'button';
      logoutButton.addEventListener('click', logout);
      const profile = el('a', '', document.createTextNode(session.name ? `Hi, ${session.name}` : 'My Profile'));
      profile.href = dashboardUrl;
      item.replaceChildren(profile);
      item.after(el('li', '', logoutButton));
    }
  });
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  // header data comes from the nav-data sheet; the rich-text nav page is the fallback
  const sheetRows = await fetchNavSheet();
  const fragment = sheetRows ? sheetToFragment(sheetRows) : await fetchNav();
  if (!fragment) return;
  block.textContent = '';

  const sections = childrenOfType(fragment, 'div');
  const brandSection = sections[0];
  const drawerSection = sections.length > 2 ? sections[sections.length - 1] : null;
  const middle = sections.slice(1, drawerSection ? -1 : undefined);
  const menuSections = middle.filter((s) => s.querySelector(':scope > h2'));
  const toolsSection = middle.find((s) => !s.querySelector(':scope > h2'));

  const nav = el('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');
  const state = headerState(block);

  // brand
  const brand = el('div', 'nav-brand');
  appendBrandLogo(brand, brandSection?.querySelector('img'), brandSection?.querySelector('a'));
  nav.append(brand);

  // drawer
  let drawerParts;
  let drawerToggle;
  const closeDrawer = () => {
    if (!drawerParts) return;
    drawerParts.backdrop.classList.remove('is-open');
    document.body.classList.remove('nav-drawer-open');
    if (drawerToggle) {
      drawerToggle.setAttribute('aria-expanded', 'false');
      drawerToggle.focus();
    }
  };
  const openDrawer = (btn) => {
    if (!drawerParts) return;
    if (drawerParts.backdrop.classList.contains('is-open')) {
      closeDrawer();
      return;
    }
    drawerToggle = btn;
    btn.setAttribute('aria-expanded', 'true');
    drawerParts.backdrop.classList.add('is-open');
    document.body.classList.add('nav-drawer-open');
    if (isDesktop.matches) drawerParts.close.focus();
  };

  // menus
  const menus = buildMenus(menuSections, state);
  nav.append(menus);

  // tools
  if (toolsSection) nav.append(buildTools(toolsSection, state, openDrawer));

  if (drawerSection) {
    drawerParts = buildDrawer(drawerSection);
    drawerParts.close.addEventListener('click', closeDrawer);
    drawerParts.backdrop.addEventListener('click', (e) => {
      if (e.target === drawerParts.backdrop) closeDrawer();
    });
    // clicks inside the menu panel must not collapse its accordion rows
    drawerParts.drawer.addEventListener('click', (e) => e.stopPropagation());
  }

  // place the menus in the bar (desktop) or in the drawer (mobile)
  const placeMenus = () => {
    if (isDesktop.matches || !drawerParts) brand.after(menus);
    else drawerParts.drawer.querySelector('.nav-drawer-menus').append(menus);
  };

  // global close behaviour
  document.addEventListener('click', () => state.closeAll());
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (drawerParts?.backdrop.classList.contains('is-open')) closeDrawer();
    const open = block.querySelector('[aria-expanded="true"]:not(.nav-drawer-toggle)');
    state.closeAll();
    if (open) open.focus();
  });
  isDesktop.addEventListener('change', () => {
    state.closeAll();
    closeDrawer();
    placeMenus();
  });

  const wrapper = el('div', 'nav-wrapper', nav);
  block.append(wrapper);
  if (drawerParts) block.append(drawerParts.backdrop);
  applySession(block);
  placeMenus();
}
