/*
 * Footer block
 * Builds the footer from the footer fragment (content/footer.plain.html).
 *
 * Fragment contract (top-level sections, in order):
 *  1. top: logo link, <h2> social title, one Image component per social icon
 *       - a <ul> of social icon links is also supported
 *  2..n-2. expandable bands shown by the "View More" toggle:
 *       - a band with <h3> headings becomes accordion rows (groups of 4)
 *       - any other band is laid out as columns, split at each <h2> / list boundary
 *  n-1. toggle labels: <p>collapsed label</p><p>expanded label</p>
 *  n. copyright
 */

import { normalizeFragmentMarkup, appendBrandLogo } from '../../scripts/utilities.js';
import { openCookiePreferences } from '../../scripts/martech.js';

const GROUPS_PER_ROW = 4;
// production switches from single groups to whole rows above 520px
const isRowLayout = window.matchMedia('(width > 520px)');

async function fetchFooter() {
  // metadata-independent: /content first (local preview), then root (DA/EDS)
  let url = '/footer.plain.html';
  let resp = await fetch('/footer.plain.html');
  if (!resp.ok) {
    url = '/footer.plain.html';
    resp = await fetch('/footer.plain.html');
  }
  if (!resp.ok) return null;
  const tpl = document.createElement('div');
  tpl.innerHTML = await resp.text();
  normalizeFragmentMarkup(tpl);
  const base = new URL(url, window.location.href);
  tpl.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
    img.loading = 'lazy';
  });
  return tpl;
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.forEach((c) => c && node.append(c));
  return node;
}

function wrap(className, ...children) {
  return el('div', className, el('div', 'footer-wrapper', ...children));
}

function openInNewTab(scope, selector) {
  scope.querySelectorAll(selector).forEach((a) => {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
}

const socialProfiles = new Map([
  ['YouTube', 'https://www.youtube.com/@BajajGeneralIn'],
  ['Instagram', 'https://www.instagram.com/bajajgeneralinsurance/'],
  ['Facebook', 'https://www.facebook.com/BajajGeneralIns/'],
  ['LinkedIn', 'https://www.linkedin.com/company/bajaj-general-insurance/'],
  ['X', 'https://x.com/bajajgeneral'],
]);

function socialIcon(img, index) {
  const authored = img.closest('a[href]');
  if (authored) return authored;

  // The current footer's fifth image (X) has no alt text.
  const name = img.alt.trim().toLowerCase() || (index === 4 ? 'x' : '');
  const key = name.replace(/^insta$/, 'instagram').replace(/^twitter$/, 'x');
  const label = [...socialProfiles.keys()].find((profile) => profile.toLowerCase() === key);
  if (!label) return el('span', 'footer-social-icon', img);

  const link = el('a', '', img);
  link.href = socialProfiles.get(label);
  link.setAttribute('aria-label', label);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function buildTop(section) {
  const brand = el('div', 'footer-brand');
  const children = [...section.children];
  const title = section.querySelector('h2');
  const titleIndex = children.findIndex((child) => child.contains(title));
  const brandContent = children.slice(0, titleIndex < 0 ? children.length : titleIndex);
  const logoImage = brandContent.find((child) => child.querySelector('img'))?.querySelector('img');
  const logoLink = logoImage?.closest('a[href]')
    || brandContent.find((child) => child.querySelector('a[href]'))?.querySelector('a[href]');
  appendBrandLogo(brand, logoImage, logoLink);
  const social = el('div', 'footer-social');
  const icons = title ? children.slice(titleIndex + 1)
    .map((child) => (child.matches('img') ? child : child.querySelector('img')))
    .filter((img) => img && !img.closest('ul')) : [];
  const list = icons.length ? el('ul') : section.querySelector('ul');
  icons.forEach((img, index) => {
    list.append(el('li', '', socialIcon(img, index)));
  });
  if (title) social.append(title);
  if (list) {
    list.className = 'footer-social-list';
    list.querySelectorAll('a').forEach((a) => {
      const img = a.querySelector('img');
      if (img?.alt && !a.hasAttribute('aria-label')) a.setAttribute('aria-label', img.alt);
    });
    social.append(list);
  }
  return wrap('footer-top', brand, social);
}

/* columns: a new column starts at each <ul> or <h2> that follows other content */
function buildColumnsBand(section) {
  const cols = [];
  let current = null;
  let lastTag = null;
  [...section.children].forEach((child) => {
    const startsNew = !current
      || child.tagName === 'H2'
      || (child.tagName === 'UL' && lastTag !== 'H2')
      || (child.tagName === 'P' && lastTag === 'UL');
    if (startsNew) {
      current = el('div', 'footer-column');
      cols.push(current);
    }
    current.append(child);
    lastTag = child.tagName;
  });
  return wrap('footer-columns', ...cols);
}

function buildAccordionBand(section) {
  const groups = [];
  let group;
  [...section.children].forEach((child) => {
    if (child.tagName === 'H3') {
      group = { title: child.textContent.trim(), lists: [] };
      groups.push(group);
    } else if (child.tagName === 'UL' && group) group.lists.push(child);
  });
  const rows = [];
  for (let i = 0; i < groups.length; i += GROUPS_PER_ROW) {
    const row = el('div', 'footer-products-row');
    const rowId = `footer-products-row-${rows.length}`;
    const cols = groups.slice(i, i + GROUPS_PER_ROW).map((g) => {
      const btn = el('button', 'footer-products-title', document.createTextNode(g.title));
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', rowId);
      const col = el('div', 'footer-products-group', btn);
      g.lists.forEach((ul) => {
        ul.className = 'footer-products-list';
        col.append(ul);
      });
      return col;
    });
    const grid = el('div', 'footer-products-grid', ...cols);
    grid.id = rowId;
    const setExpanded = () => {
      row.querySelectorAll('.footer-products-group').forEach((g) => {
        const open = row.classList.contains('is-open') || g.classList.contains('is-open');
        g.querySelector('.footer-products-title').setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    };
    row.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const trigger = e.target.closest('.footer-products-title, .footer-products-chevron');
      if (!trigger) return;
      if (isRowLayout.matches) {
        // rows: any title opens the whole row
        row.classList.toggle('is-open');
      } else {
        // phone: each group opens on its own, one at a time per row
        const current = trigger.closest('.footer-products-group');
        row.querySelectorAll('.footer-products-group').forEach((g) => {
          g.classList.toggle('is-open', g === current && !g.classList.contains('is-open'));
        });
      }
      setExpanded();
    });
    const chevron = el('button', 'footer-products-chevron');
    chevron.type = 'button';
    chevron.setAttribute('aria-label', 'Toggle product links');
    chevron.setAttribute('aria-controls', rowId);
    row.append(grid, chevron);
    rows.push(row);
  }
  const band = wrap('footer-products', ...rows);
  openInNewTab(band, 'a');
  return band;
}

function buildDisclaimerOrColumns(section) {
  // a band whose images sit in their own paragraphs gets a text + logos layout
  const logoParas = [...section.children].filter((c) => c.tagName === 'P' && c.querySelector('img') && !c.textContent.trim());
  if (!logoParas.length) return buildColumnsBand(section);
  const text = el('div', 'footer-disclaimer-text');
  const logos = el('div', 'footer-disclaimer-logos');
  [...section.children].forEach((child) => {
    (logoParas.includes(child) ? logos : text).append(child);
  });
  return wrap('footer-disclaimer', text, logos);
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await fetchFooter();
  if (!fragment) return;
  block.textContent = '';
  const sections = [...fragment.children].filter((c) => c.tagName === 'DIV');
  if (sections.length < 3) {
    block.append(...sections);
    return;
  }
  const [topSection] = sections;
  const copyrightSection = sections[sections.length - 1];
  const toggleSection = sections[sections.length - 2];
  const bandSections = sections.slice(1, -2);

  const footer = el('div', 'footer-inner');
  footer.append(buildTop(topSection));

  const full = el('div', 'footer-full');
  full.id = 'footer-full';
  full.hidden = true;
  bandSections.forEach((section) => {
    if (section.querySelector(':scope > h3')) full.append(buildAccordionBand(section));
    else full.append(buildDisclaimerOrColumns(section));
  });
  openInNewTab(full, 'a[href$=".pdf"]');
  footer.append(full);

  // View More / View Less
  const labels = [...toggleSection.querySelectorAll('p')].map((p) => p.textContent.trim());
  const [moreLabel, lessLabel] = labels;
  const label = el('span', 'footer-toggle-label', document.createTextNode(moreLabel || ''));
  const toggle = el('button', 'footer-toggle', el('span', 'footer-toggle-icon'), label);
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', full.id);
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    full.hidden = !open;
    label.textContent = (open ? lessLabel : moreLabel) || '';
  });
  footer.append(el('div', 'footer-toggle-wrap', toggle));

  const copyright = el('div', 'footer-copyright');
  copyright.append(...copyrightSection.childNodes);
  footer.append(copyright);

  // cookie preferences link opens the consent manager when one is present
  footer.querySelectorAll('a[href="#cookie-settings"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openCookiePreferences();
    });
  });

  // accordion behaviour differs per layout: reset open states when crossing the breakpoint
  isRowLayout.addEventListener('change', () => {
    footer.querySelectorAll('.footer-products-row, .footer-products-group').forEach((n) => n.classList.remove('is-open'));
    footer.querySelectorAll('.footer-products-title').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });

  block.append(footer);
}
