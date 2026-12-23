let sliderCount = 0;

/**
 * Copies an item for the seamless loop: hidden from assistive tech, not focusable,
 * and without ids or Universal Editor instrumentation (so it is never edited twice).
 */
function cloneItem(item) {
  const clone = item.cloneNode(true);
  clone.classList.add('slider-clone');
  clone.setAttribute('aria-hidden', 'true');
  [clone, ...clone.querySelectorAll('*')].forEach((el) => {
    el.removeAttribute('id');
    [...el.attributes].forEach(({ name }) => {
      if (name.startsWith('data-aue') || name.startsWith('data-richtext')) el.removeAttribute(name);
    });
    if (el.matches('a, button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
  });
  return clone;
}

/**
 * Shared horizontal slider behaviour for blocks that render a scroll-snap track.
 * Adds previous/next buttons and a progress bar after the track, and keeps them
 * in sync with the scroll position. Controls are hidden (via data-overflow) when
 * every item already fits.
 * @param {Element} block the block element the controls belong to
 * @param {Element} track the scrollable list element
 * @param {Object} [opts]
 * @param {string} [opts.label] accessible label for the slider region
 * @param {boolean} [opts.paginationOnly] navigate by card position without drag or wheel gestures
 * @param {boolean} [opts.singleStep] move one card toward the selected page or swipe direction
 * @param {boolean} [opts.rewind] step one card per gesture and wrap after the last view
 * @param {boolean} [opts.dots] use page buttons instead of arrows and a progress bar
 * @param {boolean} [opts.loop] seamless infinite loop (source sliders with infinite: true):
 *   copies of the items sit before and after the real ones, and the track is silently
 *   moved back onto the real items after each scroll, so there is never an end
 * @param {number|function(): number} [opts.swipeStep] items moved by one trackpad swipe:
 *   return zero to let the browser handle the gesture with native momentum
 * @param {function(): number} [opts.progressStep] items per progress segment
 * @param {function(number): void} [opts.slideTo] animate pagination to a scroll offset
 * @returns {Element} the controls element
 */
export default function initSlider(block, track, {
  label = 'Slider', dots = false, loop = false, swipeStep = 0, progressStep, slideTo,
  rewind = false, singleStep = rewind, paginationOnly = false,
} = {}) {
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
  if (rewind) {
    next.hidden = true;
    controls.append(next);
  }

  const items = [...track.children];
  const count = items.length;

  // seamless loop: one full set of copies on each side of the real items
  const before = loop ? items.map(cloneItem) : [];
  const after = loop ? items.map(cloneItem) : [];
  track.prepend(...before);
  track.append(...after);
  let looping = false; // copies shown (only while the real items overflow)
  let shift = 0; // scroll position of the first real item
  let setWidth = 0; // width of one full set of items, gaps included
  const showClones = (show) => {
    [...before, ...after].forEach((clone) => { clone.style.display = show ? '' : 'none'; });
  };

  let width;
  let size;
  let max; // scroll range of the real items
  let stride;
  let finalStep;
  let scrollWidth;
  let activeDot;

  // position within the real items, whichever copy is on screen
  const position = (left = track.scrollLeft) => {
    if (!looping || setWidth <= 0) return left;
    return (((left - shift) % setWidth) + setWidth) % setWidth;
  };

  // move without animation or snapping (used to hop between copies)
  const jump = (left) => {
    track.style.scrollSnapType = 'none';
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = left;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (track.classList.contains('is-dragging')) return;
      track.style.scrollSnapType = '';
      track.style.scrollBehavior = '';
    }));
  };

  // A full last view is a stop. The next step travels through the adjacent copy.
  const lastStop = () => Math.max(0, Math.ceil((max - 1) / size));
  const stepFrom = (start, direction) => {
    if (!size || max <= 1) return;
    const last = lastStop();
    const index = Math.round((start - shift) / size);
    const target = Math.min(last, Math.max(0, index)) + direction;
    if (!looping) {
      track.scrollTo({
        left: Math.min(max, Math.max(0, target * size)),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
      return;
    }
    let offset = target * size;
    if (target > last) offset = setWidth;
    if (target < 0) offset = last * size - setWidth;
    slideTo(shift + offset);
  };

  let measure;
  // progress is page based: one segment per "page" of fully visible items, and only
  // the current page's segment is filled (source slick dots: one bar per page)
  const update = () => {
    if (track.clientWidth !== width || Math.abs(track.scrollWidth - scrollWidth) > 1) {
      measure();
      return;
    }
    const overflow = max > 1;
    const scrollLeft = position();
    const perPage = progressStep?.()
      || (size > 0 ? Math.max(1, Math.floor((width + 1) / size)) : count);
    if (dots) {
      const pageStart = (index) => {
        if (looping) return index * perPage * size;
        if (index === finalStep) return max;
        return Math.min(max, index * stride);
      };
      let pages = finalStep + 1;
      if (looping) pages = rewind ? lastStop() + 1 : Math.ceil(count / perPage);
      if (pagination.children.length !== pages) {
        pagination.replaceChildren(...Array.from({ length: pages }, (_, index) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.setAttribute('aria-label', `Page ${index + 1} of ${pages}`);
          button.setAttribute('aria-controls', track.id);
          button.addEventListener('click', () => {
            if (rewind) {
              const current = Math.round((track.scrollLeft - shift) / size);
              const wrap = current === lastStop() && (index === 0 || index === current);
              stepFrom(track.scrollLeft, wrap ? 1 : Math.sign(index - current));
              return;
            }
            let left = shift + pageStart(index);
            if (singleStep) {
              const current = Math.min(finalStep, Math.round(track.scrollLeft / size));
              left = pageStart(current + Math.sign(index - current));
            }
            if (slideTo) {
              slideTo(left);
              return;
            }
            track.scrollTo({
              left,
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            });
          });
          return button;
        }));
      }
      const first = looping ? Math.round(scrollLeft / size) % count : 0;
      let closest = rewind ? Math.min(first, pages - 1) : Math.floor(first / perPage);
      if (!looping) {
        let distance = Infinity;
        [...pagination.children].forEach((button, index) => {
          const delta = Math.abs(scrollLeft - pageStart(index));
          if (delta < distance) {
            closest = index;
            distance = delta;
          }
        });
      }
      const currentDot = pagination.children[closest];
      if (activeDot !== currentDot) {
        activeDot?.removeAttribute('aria-current');
        currentDot.setAttribute('aria-current', 'page');
        activeDot = currentDot;
      }
      return;
    }
    const pages = overflow ? Math.max(1, Math.ceil(count / Math.max(perPage, 1))) : 1;
    let page = pages - 1;
    if (looping) {
      const first = size > 0 ? Math.round(scrollLeft / size) % count : 0;
      page = Math.min(pages - 1, Math.floor(first / perPage));
    } else if (overflow && scrollLeft < max - 1) {
      const first = size > 0 ? Math.round(scrollLeft / size) : 0;
      page = Math.min(pages - 1, Math.floor(first / perPage));
    }
    if (controls.dataset.page !== String(page + 1) || controls.dataset.pages !== String(pages)) {
      bar.style.width = `${100 / pages}%`;
      bar.style.marginLeft = `${(page * 100) / pages}%`;
      controls.dataset.pages = pages;
      controls.dataset.page = page + 1;
    }
    prev.disabled = !overflow || (!looping && scrollLeft <= 1);
    next.disabled = !overflow || (!looping && scrollLeft >= max - 1);
  };

  measure = () => {
    const keep = position();
    const card = rewind && size ? Math.round(keep / size) % count : 0;
    width = track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    size = items[0] ? items[0].getBoundingClientRect().width + gap : width;
    const visibleCards = size > 0 ? Math.max(1, Math.floor((width + gap + 1) / size)) : 0;
    stride = singleStep || paginationOnly ? size : size * visibleCards;
    if (loop) {
      // the copies are only needed while the real items do not all fit
      showClones(false);
      max = track.scrollWidth - width;
      looping = max > 1;
      showClones(looping);
      if (looping) {
        shift = items[0].offsetLeft - track.firstElementChild.offsetLeft;
        setWidth = after[0].offsetLeft - items[0].offsetLeft;
        const offset = rewind ? Math.min(card, lastStop()) * size : Math.min(keep, setWidth - 1);
        jump(shift + offset);
      } else {
        shift = 0;
        setWidth = 0;
      }
    } else {
      max = track.scrollWidth - width;
    }
    // A small trailing gutter should not create a separate video stop.
    const steps = stride > 0 && max > 1 ? max / stride : 0;
    finalStep = Math.ceil(steps);
    if (paginationOnly && singleStep && steps > 0) {
      finalStep = Math.max(1, Math.round(steps));
    }
    scrollWidth = track.scrollWidth;
    block.dataset.overflow = max > 1;
    update();
  };

  // after a scroll settles on a copy, hop to the same spot on the real items
  let settle = null;
  const recentre = () => {
    if (!looping || track.matches('.is-dragging, .is-auto-sliding')) return;
    const left = track.scrollLeft;
    if (left < shift - 1 || left > shift + setWidth - 1) jump(shift + position(left));
  };
  track.addEventListener('scroll', () => {
    update();
    if (!looping) return;
    clearTimeout(settle);
    settle = setTimeout(recentre, 150);
  }, { passive: true });

  // glide by a distance; in the loop, first hop to the matching copy when the
  // glide would run past the copies (big steps such as four cards at once)
  const glide = (delta) => {
    if (!looping) {
      track.scrollBy({ left: delta, behavior: 'smooth' });
      return;
    }
    let left = track.scrollLeft;
    if (left + delta > track.scrollWidth - width) left -= setWidth;
    else if (left + delta < 0) left += setWidth;
    if (left !== track.scrollLeft) jump(left);
    track.scrollTo({ left: left + delta, behavior: 'smooth' });
  };
  const go = (direction) => glide(direction * size);
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => {
    if (rewind) stepFrom(track.scrollLeft, 1);
    else go(1);
  });

  // Single-step sliders also handle touch drags to detect a swipe beyond the end.
  let drag = null;
  const endDrag = (event) => {
    if (!drag) return;
    const { moved, left: start, x } = drag;
    drag = null;
    track.classList.remove('is-dragging');
    if (!moved) return;
    if (singleStep) {
      const dx = x - event.clientX;
      const direction = event.type === 'pointerup' && Math.abs(dx) > 24 ? Math.sign(dx) : 0;
      track.style.scrollSnapType = '';
      track.style.scrollBehavior = '';
      stepFrom(start, direction);
    } else {
      // glide to the nearest item, then give snapping back (and recentre the loop)
      const base = looping ? shift : 0;
      const limit = looping ? track.scrollWidth - width : max;
      const steps = size > 0 ? Math.round((track.scrollLeft - base) / size) : 0;
      const left = size > 0 ? base + steps * size : track.scrollLeft;
      track.scrollTo({ left: Math.min(limit, Math.max(0, left)), behavior: 'smooth' });
      setTimeout(() => {
        track.style.scrollSnapType = '';
        track.style.scrollBehavior = '';
        recentre();
      }, 600);
    }
    // A touch swipe may emit no click. Never swallow the next tap.
    const suppressClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    track.addEventListener('click', suppressClick, { capture: true, once: true });
    setTimeout(() => track.removeEventListener('click', suppressClick, true), 0);
  };
  track.addEventListener('pointerdown', (e) => {
    if (paginationOnly) return;
    if ((!singleStep && e.pointerType !== 'mouse') || e.button !== 0 || max <= 1) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false };
  });
  track.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      track.classList.add('is-dragging');
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';
      track.setPointerCapture(e.pointerId);
    }
    const distance = singleStep ? Math.max(-size, Math.min(size, dx)) : dx;
    track.scrollLeft = drag.left - distance;
  });
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);
  track.addEventListener('dragstart', (e) => e.preventDefault());

  // trackpad: one horizontal swipe moves one step, however far the fingers travel
  if (!paginationOnly && (swipeStep || singleStep)) {
    let swiping = false;
    let idle = null;
    track.addEventListener('wheel', (e) => {
      if (max <= 1 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const step = typeof swipeStep === 'function' ? swipeStep() : swipeStep;
      if (!step && !singleStep) return;
      e.preventDefault();
      clearTimeout(idle);
      idle = setTimeout(() => { swiping = false; }, 120); // a swipe ends when its events stop
      if (swiping || Math.abs(e.deltaX) < 4) return;
      swiping = true;
      if (singleStep) stepFrom(track.scrollLeft, Math.sign(e.deltaX));
      else glide(Math.sign(e.deltaX) * step * size);
    }, { passive: false });
  }

  if (window.ResizeObserver) {
    const observer = new ResizeObserver(() => measure());
    observer.observe(track);
    items.forEach((item) => observer.observe(item));
  }
  // layout can still settle after this runs (late styles, images, lazy sections):
  // measure again when images load and when the slider comes into view
  items.forEach((item) => item.querySelectorAll('img').forEach((img) => {
    if (!img.complete) img.addEventListener('load', () => measure(), { once: true });
  }));
  if (window.IntersectionObserver) {
    new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) measure();
    }).observe(track);
  }
  window.addEventListener('load', () => measure(), { once: true });
  measure();

  return controls;
}

// Slide animation, autoplay and responsive card scaling.
export function createSlideAnimation(track) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame;
  const stopSlide = () => {
    cancelAnimationFrame(frame);
    track.classList.remove('is-auto-sliding');
  };

  const slideTo = (target, duration = 900) => {
    cancelAnimationFrame(frame);
    const start = track.scrollLeft;
    if (reducedMotion.matches || Math.abs(target - start) < 1) {
      stopSlide();
      track.scrollLeft = target;
      return;
    }
    const started = performance.now();
    track.classList.add('is-auto-sliding');
    const animate = (now) => {
      const progress = Math.min(1, Math.max(0, now - started) / duration);
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      track.scrollLeft = start + (target - start) * eased;
      if (progress < 1) frame = requestAnimationFrame(animate);
      else frame = requestAnimationFrame(stopSlide);
    };
    frame = requestAnimationFrame(animate);
  };

  return { slideTo, stopSlide, reducedMotion };
}

export function initAutoplay(track, controls, getStep = () => 1, interval = 10000) {
  const next = controls.querySelector('.slider-next');
  const { slideTo, stopSlide, reducedMotion } = createSlideAnimation(track);
  let visible = false;
  let interacting = false;
  let timer;
  const advance = () => {
    if (!track.isConnected) {
      clearInterval(timer);
      return;
    }
    if (next?.hidden) {
      if (controls.parentElement.dataset.overflow === 'true') next.click();
      return;
    }
    if (next?.disabled || controls.parentElement.dataset.overflow !== 'true') return;
    const [first, second] = track.children;
    if (!second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (!step) return;
    const target = (Math.round(track.scrollLeft / step) + getStep()) * step;
    slideTo(target);
  };

  const schedule = () => {
    clearInterval(timer);
    if (reducedMotion.matches || !visible || interacting || document.hidden || track.matches(':focus-within')) {
      stopSlide();
      return;
    }
    timer = setInterval(advance, interval);
  };

  reducedMotion.addEventListener('change', schedule);
  controls.addEventListener('click', () => {
    if (!next) stopSlide();
    schedule();
  }, true);
  track.addEventListener('pointerdown', () => {
    interacting = true;
    schedule();
  });
  const release = () => {
    interacting = false;
    schedule();
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('pointerleave', release);
  track.addEventListener('wheel', (event) => {
    if (!event.defaultPrevented) stopSlide();
    schedule();
  }, { passive: true });
  track.addEventListener('scroll', () => {
    // Only manual scrolling should restart the countdown.
    if (!track.classList.contains('is-auto-sliding')) schedule();
  }, { passive: true });
  track.addEventListener('focusin', schedule);
  track.addEventListener('focusout', () => requestAnimationFrame(schedule));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(track);
  return slideTo;
}

export function initCardScaling(track, breakpoint) {
  // Follow the swipe continuously, including the copies at either end of the loop.
  const motion = window.matchMedia(`(width < ${breakpoint}px) and (prefers-reduced-motion: no-preference)`);
  const items = [...track.children];
  const scaleCards = () => {
    if (!motion.matches) return;
    const inset = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
    const left = track.getBoundingClientRect().left + inset;
    const bounds = items.map((item) => item.getBoundingClientRect());
    bounds.forEach((rect, index) => {
      if (!rect.width) return;
      const distance = Math.min(1, Math.abs(rect.left - left) / rect.width);
      const scale = String(1 - 0.15 * distance);
      const { style } = items[index];
      if (style.getPropertyValue('--card-scale') !== scale) {
        style.setProperty('--card-scale', scale);
      }
    });
  };
  track.addEventListener('scroll', scaleCards, { passive: true });
  motion.addEventListener('change', scaleCards);
  new ResizeObserver(scaleCards).observe(track);
  scaleCards();
}
