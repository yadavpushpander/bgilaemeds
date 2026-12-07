/*
 * Header block
 * Builds the site header from the nav-data sheet (see nav-sheet.js), falling back to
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

import normalizeFragmentMarkup from '../../scripts/fragment-markup.js';
import { fetchNavSheet, sheetToFragment } from './nav-sheet.js';

const isDesktop = window.matchMedia('(width >= 1200px)');

async function fetchNav() {
  // metadata-independent: /content first (local preview), then root (DA/EDS)
  let url = '/content/nav.plain.html';
  let resp = await fetch('/content/nav.plain.html');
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
  const placeholder = nested.textContent.trim();
  const form = el('form', 'nav-search-form');
  form.setAttribute('role', 'search');
  form.action = '/search-results';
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
  form.append(input, close);
  return form;
}

function buildChoicePopup(nested) {
  const list = el('ul', 'nav-choice-list');
  childrenOfType(nested, 'li').forEach((li, i) => {
    const opt = el('button', 'nav-choice', el('span', '', document.createTextNode(li.textContent.trim())), el('i'));
    opt.type = 'button';
    opt.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    opt.addEventListener('click', () => {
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
    const img = childrenOfType(li, 'img')[0];
    const nested = childrenOfType(li, 'ul')[0];
    if (directLink) {
      const icon = directLink.querySelector('img');
      if (icon) directLink.setAttribute('aria-label', icon.alt);
      directLink.classList.add('nav-tool-button');
      item.append(directLink);
    } else if (img) {
      const btn = el('button', 'nav-tool-button', img);
      btn.type = 'button';
      btn.setAttribute('aria-label', img.alt);
      img.alt = '';
      item.append(btn);
      if (nested) {
        const popup = el('div', 'nav-popup');
        popup.id = `nav-popup-${i}`;
        const isSearch = /search/i.test(btn.getAttribute('aria-label'));
        const liCount = childrenOfType(nested, 'li').length;
        const plainText = childrenOfType(nested, 'li').every((n) => !n.querySelector('a, img'));
        if (isSearch) {
          popup.classList.add('nav-popup-search');
          popup.append(buildSearchPopup(nested, btn));
        } else if (plainText && liCount > 2) {
          popup.classList.add('nav-popup-choices');
          popup.append(buildChoicePopup(nested));
        } else {
          popup.classList.add('nav-popup-card');
          popup.append(buildCardPopup(nested));
        }
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', popup.id);
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const open = btn.getAttribute('aria-expanded') === 'true';
          state.closeAll(btn);
          btn.setAttribute('aria-expanded', open ? 'false' : 'true');
          if (!open && isSearch) popup.querySelector('input')?.focus();
        });
        popup.addEventListener('click', (e) => e.stopPropagation());
        item.append(popup);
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
  const logoLink = brandSection?.querySelector('a');
  if (logoLink) brand.append(logoLink);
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
  placeMenus();
}
