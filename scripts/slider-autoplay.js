export default function initAutoplay(track, controls, getStep = () => 1) {
  const next = controls.querySelector('.slider-next');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let interacting = false;
  let timer;
  let frame;
  const stopSlide = () => {
    cancelAnimationFrame(frame);
    track.classList.remove('is-auto-sliding');
  };

  const advance = () => {
    if (!track.isConnected || next.disabled) return;
    const [first, second] = track.children;
    if (!second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (!step) return;
    const start = track.scrollLeft;
    const target = (Math.round(start / step) + getStep()) * step;
    const started = performance.now();
    track.classList.add('is-auto-sliding');
    const animate = (now) => {
      const progress = Math.min(1, Math.max(0, now - started) / 900);
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      track.scrollLeft = start + (target - start) * eased;
      if (progress < 1) frame = requestAnimationFrame(animate);
      else stopSlide();
    };
    frame = requestAnimationFrame(animate);
  };

  const schedule = () => {
    clearTimeout(timer);
    if (reducedMotion.matches || !visible || interacting || document.hidden || track.querySelector(':focus')) {
      stopSlide();
      return;
    }
    timer = setTimeout(advance, 10000);
  };

  reducedMotion.addEventListener('change', schedule);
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
  track.addEventListener('wheel', () => {
    stopSlide();
    schedule();
  }, { passive: true });
  track.addEventListener('scroll', schedule, { passive: true });
  track.addEventListener('focusin', schedule);
  track.addEventListener('focusout', schedule);
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(track);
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
