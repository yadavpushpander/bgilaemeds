import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Product hero: an illustration row and a content row (eyebrow, H1, CTA).
 * @param {Element} block the block element
 */
export default function decorate(block) {
  [...block.children].forEach((row) => {
    const hasPicture = !!row.querySelector('picture');
    const hasText = row.textContent.trim() !== '';
    if (hasPicture && !hasText) {
      row.className = 'hero-product-image';
      return;
    }
    row.className = 'hero-product-content';
    const heading = row.querySelector('h1, h2, h3, h4, h5, h6');
    const eyebrow = heading?.previousElementSibling;
    if (eyebrow && eyebrow.tagName === 'P' && !eyebrow.querySelector('a, picture')) {
      eyebrow.classList.add('hero-product-eyebrow');
    }
  });

  const wrapper = block.parentElement;
  const section = wrapper?.parentElement;
  if (section?.matches('.blue-gradient.split')
    && wrapper.nextElementSibling?.matches('.accordion-features-wrapper')) {
    const background = wrapper.previousElementSibling;
    if (background?.matches('.default-content-wrapper') && background.textContent.trim()) {
      background.classList.add('hero-product-background');
    }
  }

  block.querySelectorAll('.hero-product-image picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, true, [{ media: '(min-width: 900px)', width: '1200' }, { width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
}
