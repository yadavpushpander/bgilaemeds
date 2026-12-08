let sliderCount = 0;

/**
 * Shared horizontal slider behaviour for blocks that render a scroll-snap track.
 * Adds previous/next buttons and a progress bar after the track, and keeps them
 * in sync with the scroll position. Controls are hidden (via data-overflow) when
 * every item already fits.
 * @param {Element} block the block element the controls belong to
 * @param {Element} track the scrollable list element
 * @param {Object} [opts]
 * @param {string} [opts.label] accessible label for the slider region
 * @param {boolean} [opts.dots] use page buttons instead of arrows and a progress bar
 * @returns {Element} the controls element
 */
export default function initSlider(block, track, { label = 'Slider', dots = false } = {}) {
  track.classList.add('slider-track');
  track.setAttribute('tabindex', '0');
  track.setAttribute('aria-label', label);

  const controls = document.createElement('div');
  controls.className = 'slider-controls';
  controls.innerHTML = `
    <button type="button" class="slider-prev" aria-label="Previous"></button>
    <div class="slider-progress" aria-hidden="true"><span class="slider-progress-bar"></span></div>
    <button type="button" class="slider-next" aria-label="Next"></button>
  `;
  track.after(controls);

  sliderCount += 1;
  track.id = track.id || `slider-track-${sliderCount}`;

  const prev = controls.querySelector('.slider-prev');
  const next = controls.querySelector('.slider-next');
  const bar = controls.querySelector('.slider-progress-bar');
  prev.setAttribute('aria-controls', track.id);
  next.setAttribute('aria-controls', track.id);
  const pagination = document.createElement('div');
  pagination.className = 'slider-pagination';
  if (dots) controls.replaceChildren(pagination);

  let width;
  let size;
  let max;
  let stride;
  let activeDot;

  // progress is page based: one segment per "page" of fully visible items,
  // filled up to the current page (e.g. 1/3 at the start of a 3-page slider)
  const update = () => {
    const overflow = max > 1;
    const { scrollLeft } = track;
    const count = track.children.length;
    if (dots) {
      const pages = overflow && stride > 0 ? Math.ceil(max / stride) + 1 : 1;
      if (pagination.children.length !== pages) {
        pagination.replaceChildren(...Array.from({ length: pages }, (_, index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.setAttribute('aria-label', `Page ${index + 1} of ${pages}`);
          button.setAttribute('aria-controls', track.id);
          button.addEventListener('click', () => {
            track.scrollTo({
              left: index ? Math.min(max, index * stride) : 0,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            });
          });
          return button;
        }));
      }
      let closest = 0;
      let distance = Infinity;
      [...pagination.children].forEach((button, index) => {
        const left = index ? Math.min(max, index * stride) : 0;
        const delta = Math.abs(scrollLeft - left);
        if (delta < distance) {
          closest = index;
          distance = delta;
        }
      });
      const currentDot = pagination.children[closest];
      if (activeDot !== currentDot) {
        activeDot?.removeAttribute('aria-current');
        currentDot.setAttribute('aria-current', 'page');
        activeDot = currentDot;
      }
      return;
    }
    const perPage = size > 0 ? Math.max(1, Math.floor((width + 1) / size)) : count;
    const pages = overflow ? Math.max(1, Math.ceil(count / Math.max(perPage, 1))) : 1;
    let page = pages - 1;
    if (overflow && scrollLeft < max - 1) {
      const first = size > 0 ? Math.round(scrollLeft / size) : 0;
      page = Math.min(pages - 1, Math.floor(first / perPage));
    }
    if (controls.dataset.page !== String(page + 1) || controls.dataset.pages !== String(pages)) {
      bar.style.width = `${((page + 1) / pages) * 100}%`;
      controls.dataset.pages = pages;
      controls.dataset.page = page + 1;
    }
    prev.disabled = !overflow || scrollLeft <= 1;
    next.disabled = !overflow || scrollLeft >= max - 1;
  };

  const measure = () => {
    width = track.clientWidth;
    max = track.scrollWidth - width;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const item = track.firstElementChild;
    size = item ? item.getBoundingClientRect().width + gap : width;
    stride = size > 0 ? size * Math.max(1, Math.floor((width + gap + 1) / size)) : 0;
    block.dataset.overflow = max > 1;
    update();
  };

  prev.addEventListener('click', () => track.scrollBy({ left: -size, behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: size, behavior: 'smooth' }));
  track.addEventListener('scroll', update, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(measure).observe(track);
  measure();

  return controls;
}
