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

export default function initAutoplay(track, controls, getStep = () => 1, interval = 10000) {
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
