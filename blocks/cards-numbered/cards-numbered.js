import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const NUMBER = /^\s*\d{1,3}\s*[.)]?\s*$/;

/**
 * Cards with a small circled number beside the heading.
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
        div.className = 'cards-numbered-card-image';
        return;
      }
      if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
        return;
      }
      div.className = 'cards-numbered-card-body';
      const first = div.firstElementChild;
      if (first && NUMBER.test(first.textContent)) {
        first.classList.add('cards-numbered-number');
        const head = document.createElement('div');
        head.className = 'cards-numbered-head';
        const heading = first.nextElementSibling;
        first.before(head);
        head.append(first);
        if (heading && /^H[1-6]$/.test(heading.tagName)) head.append(heading);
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
}
