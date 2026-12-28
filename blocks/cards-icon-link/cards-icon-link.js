import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider, { createSlideAnimation } from '../../scripts/slider.js';
import { buildCardTabs } from '../../scripts/utilities.js';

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

function addSlider(container, list, label) {
  const { slideTo } = createSlideAnimation(list);
  initSlider(container, list, {
    label, dots: true, paginationOnly: true, dragStep: true, slideTo,
  });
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
    addSlider(block, list, 'Documents');
    return;
  }

  const groups = new Map();
  rows.forEach((row, index) => {
    const label = labels[index] || fallback;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(row);
  });

  buildCardTabs(block, groups, {
    className: 'cards-icon-link-tabs',
    label: heading?.textContent.trim() || 'Documents',
    intro: heading ? intro : null,
  }, (panel, cards, label) => {
    const list = buildList(cards);
    panel.append(list);
    addSlider(panel, list, label);
  });
}
