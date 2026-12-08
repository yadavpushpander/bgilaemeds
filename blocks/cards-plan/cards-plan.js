import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider from '../../scripts/slider.js';

/**
 * Plan cards (icon, title, check-list, CTA) in a horizontal slider.
 * A paragraph holding only emphasised text (e.g. "BestSeller") becomes a badge.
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
        div.className = 'cards-plan-card-image';
      } else if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
      } else {
        div.className = 'cards-plan-card-body';
        div.querySelectorAll(':scope > p').forEach((p) => {
          const only = p.children.length === 1 ? p.firstElementChild : null;
          if (only?.matches('em') && only.textContent.trim()
            && only.textContent.trim() === p.textContent.trim()) {
            p.classList.add('cards-plan-badge');
          }
        });
        div.querySelectorAll(':scope > ul').forEach((list) => list.classList.add('cards-plan-features'));
      }
    });
    const image = li.querySelector('.cards-plan-card-image');
    const heading = li.querySelector('.cards-plan-card-body h3');
    if (image && heading) {
      const header = document.createElement('div');
      header.className = 'cards-plan-card-header';
      heading.before(header);
      header.append(image, heading);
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
  block.replaceChildren(ul);
  initSlider(block, ul, { label: 'Plans', dots: true });
}
