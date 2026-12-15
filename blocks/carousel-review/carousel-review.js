import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider from '../../scripts/slider.js';

/**
 * Tags the paragraphs of a review text cell (quote, name, city, rating, date)
 * with classes so CSS can lay them out without relying on their position.
 * The name is the paragraph holding <strong>; the rating is the numeric one.
 * @param {Element} content the slide text cell
 */
function tagReviewFields(content) {
  if (!content) return;
  const paras = [...content.querySelectorAll('p')];
  const nameIdx = paras.findIndex((p) => p.querySelector('strong, b'));
  const before = nameIdx === -1 ? paras : paras.slice(0, nameIdx);
  const after = nameIdx === -1 ? [] : paras.slice(nameIdx + 1);
  before.forEach((p) => p.classList.add('carousel-review-quote'));
  if (nameIdx === -1) return;
  paras[nameIdx].classList.add('carousel-review-name');
  const ratingIdx = after.findIndex((p) => /^\d+(\.\d+)?$/.test(p.textContent.trim()));
  after.forEach((p, i) => {
    if (i === ratingIdx) p.classList.add('carousel-review-rating');
    else if (ratingIdx !== -1 && i > ratingIdx) p.classList.add('carousel-review-date');
    else p.classList.add('carousel-review-city');
  });
}

function reviewStep() {
  return window.innerWidth >= 600 ? 2 : 1;
}

function enableAutoplay(block, slides) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  const schedule = () => {
    clearTimeout(timer);
    if (reducedMotion.matches || !block.isConnected) return;
    timer = setTimeout(() => {
      if (!document.hidden && block.dataset.overflow === 'true'
        && !slides.matches(':active, .is-dragging')) {
        const gap = parseFloat(getComputedStyle(slides).columnGap) || 0;
        const size = slides.firstElementChild.getBoundingClientRect().width + gap;
        slides.scrollBy({ left: reviewStep() * size, behavior: 'smooth' });
      }
      schedule();
    }, 10000);
  };
  reducedMotion.addEventListener('change', schedule);
  // Restart the countdown from the last movement, including touch momentum.
  slides.addEventListener('scroll', schedule, { passive: true });
  slides.addEventListener('pointerup', schedule);
  schedule();
}

/**
 * Customer review slides (avatar | title, quote, name, city, rating, date),
 * up to four visible at once in a horizontal slider with a progress bar.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'Carousel');
  // a region needs an accessible name to be exposed as a landmark
  if (!block.hasAttribute('aria-label')) block.setAttribute('aria-label', 'Customer reviews');

  const slides = document.createElement('ul');
  slides.className = 'carousel-review-slides';

  [...block.children].forEach((row, idx) => {
    const slide = document.createElement('li');
    slide.className = 'carousel-review-slide';
    slide.dataset.slideIndex = idx;
    moveInstrumentation(row, slide);
    [...row.children].forEach((cell) => {
      const picOnly = cell.querySelector('picture') && cell.textContent.trim() === '';
      if (!picOnly && cell.textContent.trim() === '') return;
      cell.className = picOnly ? 'carousel-review-slide-image' : 'carousel-review-slide-content';
      slide.append(cell);
    });
    const heading = slide.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading?.id) slide.setAttribute('aria-labelledby', heading.id);
    tagReviewFields(slide.querySelector('.carousel-review-slide-content'));
    slides.append(slide);
  });

  slides.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '200' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  block.replaceChildren(slides);
  initSlider(block, slides, {
    label: 'Customer reviews',
    loop: true,
    swipeStep: reviewStep,
    progressStep: reviewStep,
  });
  enableAutoplay(block, slides);
}
