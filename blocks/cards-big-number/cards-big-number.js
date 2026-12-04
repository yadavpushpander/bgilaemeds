import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const NUMBER = /^\s*\d{1,3}\s*[.)]?\s*$/;
const VISIBLE_ITEMS = 4;
let toggleCount = 0;

/**
 * Text cards led by a large number (e.g. "01") and a bold lead-in.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-big-number-card-image';
      } else if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
      } else {
        div.className = 'cards-big-number-card-body';
        const first = div.firstElementChild;
        if (first && NUMBER.test(first.textContent)) first.classList.add('cards-big-number-number');
      }
    });
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
  block.replaceChildren(ul);

  // Mobile "Read More" toggle: show the first VISIBLE_ITEMS, reveal the rest on demand.
  const items = [...ul.children];
  if (items.length <= VISIBLE_ITEMS) return;
  items.slice(VISIBLE_ITEMS).forEach((li) => li.classList.add('cards-big-number-extra'));

  toggleCount += 1;
  ul.id = ul.id || `cards-big-number-list-${toggleCount}`;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cards-big-number-toggle';
  button.setAttribute('aria-controls', ul.id);
  button.setAttribute('aria-expanded', 'false');
  button.textContent = 'Read More';
  button.addEventListener('click', () => {
    const expanded = block.classList.toggle('cards-big-number-expanded');
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? 'Read less' : 'Read More';
  });
  block.append(button);
}
