import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider from '../../scripts/slider.js';

let blockCount = 0;

function buildList(rows) {
  const ul = document.createElement('ul');
  rows.forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-icon-link-card-image';
      } else if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
      } else {
        div.className = 'cards-icon-link-card-body';
      }
    });
    const link = li.querySelector('a[href]');
    if (link) {
      link.classList.add('cards-icon-link-link');
      link.classList.remove('button');
      link.closest('.button-container')?.classList.remove('button-container');
    }
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
  return ul;
}

function activateTab(tabs, selected) {
  [...tabs.children].forEach((tab) => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  });
}

function navigateTabs(event) {
  const tabs = [...event.currentTarget.children];
  const index = tabs.indexOf(event.target);
  const positions = {
    ArrowLeft: (index + tabs.length - 1) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  const next = tabs[positions[event.key]];
  if (!next) return;
  event.preventDefault();
  next.click();
  next.focus();
}

/** Group document cards by their optional third cell, preserving authored order. */
export default function decorate(block) {
  const intro = block.parentElement?.previousElementSibling;
  const heading = intro?.matches('.default-content-wrapper') ? intro.querySelector('h2') : null;
  const rows = [...block.children];
  if (!rows.length) return;
  const labels = rows.map((row) => {
    const cell = row.children[2];
    cell?.remove();
    return cell?.textContent.trim() || '';
  });
  const fallback = heading?.id === 'download-policy-document' ? 'Health' : labels.find(Boolean);
  if (!fallback) {
    const list = buildList(rows);
    block.replaceChildren(list);
    initSlider(block, list, { label: 'Documents' });
    return;
  }

  const groups = new Map();
  rows.forEach((row, index) => {
    const label = labels[index] || fallback;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(row);
  });

  blockCount += 1;
  const tabs = document.createElement('div');
  tabs.className = 'cards-icon-link-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', heading?.textContent.trim() || 'Documents');
  tabs.addEventListener('keydown', navigateTabs);
  block.replaceChildren();
  if (heading) intro.append(tabs);
  else block.append(tabs);

  groups.forEach((cards, label) => {
    const id = `documents-${blockCount}-${tabs.childElementCount}`;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = `${id}-tab`;
    tab.textContent = label;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', id);
    tab.addEventListener('click', () => activateTab(tabs, tab));
    tabs.append(tab);

    const panel = document.createElement('div');
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    const list = buildList(cards);
    panel.append(list);
    block.append(panel);
    initSlider(panel, list, { label });
  });
  activateTab(tabs, tabs.firstElementChild);
}
