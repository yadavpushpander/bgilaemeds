import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider from '../../scripts/slider.js';

function groupCardActions(body) {
  const actions = document.createElement('div');
  actions.className = 'cards-product-card-actions';
  body.querySelectorAll('p, :scope > a[href]').forEach((element) => {
    if (element.matches('a')) {
      actions.append(element);
      return;
    }
    const links = [...element.querySelectorAll('a[href]')];
    if (!links.length || element.querySelector('img')) return;
    const copy = element.cloneNode(true);
    copy.querySelectorAll('a[href]').forEach((link) => link.remove());
    if (copy.textContent.trim()) return;
    links.forEach((link) => actions.append(link));
    moveInstrumentation(element, links[0]);
    element.remove();
  });
  if (actions.children.length) body.append(actions);
}

/**
 * Product cards (illustration, heading, bullet list, CTA) in a horizontal slider.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const isCarousel = Boolean(block.closest('.product-card-carousel'));
  if (isCarousel) block.classList.add('product-card-carousel');
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-product-card-image';
      } else if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
      } else {
        div.className = 'cards-product-card-body';
        div.querySelectorAll(':scope > ul').forEach((list) => list.classList.add('cards-product-features'));
        if (isCarousel) groupCardActions(div);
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
  initSlider(block, ul, { label: 'Products' });
  if (isCarousel) return;

  // mark fully visible cards as active (the source scales the others down on mobile)
  const items = [...ul.children];
  if (window.IntersectionObserver) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-active', e.intersectionRatio >= 0.9));
    }, { root: ul, threshold: [0, 0.9, 1] });
    items.forEach((li) => io.observe(li));
  } else {
    items.forEach((li) => li.classList.add('is-active'));
  }
}
