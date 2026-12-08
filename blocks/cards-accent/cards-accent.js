import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Adds dot pagination that tracks the horizontal scroll position of the list
 * (the list only scrolls below the desktop breakpoint; dots are hidden by CSS above it).
 * @param {Element} ul the scrollable card list
 */
function addDots(ul) {
  const items = [...ul.children];
  if (items.length < 2) return;

  const dots = document.createElement('div');
  dots.className = 'cards-accent-dots';
  items.forEach((item, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.dataset.index = i;
    dot.setAttribute('aria-label', `Show card ${i + 1} of ${items.length}`);
    dots.append(dot);
  });
  ul.after(dots);

  const setActive = (index) => {
    [...dots.children].forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
      dot.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
  };

  dots.addEventListener('click', (e) => {
    const dot = e.target.closest('button[data-index]');
    if (!dot) return;
    const item = items[Number(dot.dataset.index)];
    ul.scrollTo({ left: item.offsetLeft - ul.firstElementChild.offsetLeft, behavior: 'smooth' });
  });

  const update = () => {
    const max = ul.scrollWidth - ul.clientWidth;
    if (max <= 1) {
      setActive(0);
      return;
    }
    const start = ul.firstElementChild.offsetLeft;
    let index = 0;
    let best = Infinity;
    items.forEach((item, i) => {
      const dist = Math.abs(item.offsetLeft - start - ul.scrollLeft);
      if (dist < best) {
        best = dist;
        index = i;
      }
    });
    if (ul.scrollLeft >= max - 1) index = items.length - 1;
    setActive(index);
  };

  ul.addEventListener('scroll', update, { passive: true });
  setActive(0);
}

/**
 * Soft-shadow text cards with an accent bar beside the heading.
 * Grid of cards on desktop, swipeable single-card slider with dots on smaller screens.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-accent-list';
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-accent-card';
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-accent-card-image';
      } else if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
      } else {
        div.className = 'cards-accent-card-body';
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
  addDots(ul);
}
