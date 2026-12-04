import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length) return;

  const track = document.createElement('ul');
  track.className = 'carousel-track';
  track.setAttribute('aria-label', 'Cards');
  track.setAttribute('role', 'list');
  track.tabIndex = 0;

  rows.forEach((row) => {
    const slide = document.createElement('li');
    moveInstrumentation(row, slide);
    slide.append(...row.childNodes);
    track.append(slide);
  });

  const controls = document.createElement('div');
  controls.className = 'carousel-controls';
  const buttons = [-1, 1].map((direction) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = direction < 0 ? 'Previous' : 'Next';
    button.addEventListener('click', () => {
      const rtl = getComputedStyle(track).direction === 'rtl';
      const cards = [...track.children];
      const edge = rtl ? track.getBoundingClientRect().right : track.getBoundingClientRect().left;
      const current = cards.findIndex((card) => {
        const rect = card.getBoundingClientRect();
        return rtl ? rect.left < edge - 1 : rect.right > edge + 1;
      });
      const target = cards[Math.min(Math.max(current + direction, 0), cards.length - 1)];
      const rect = target.getBoundingClientRect();
      track.scrollBy({ left: (rtl ? rect.right : rect.left) - edge });
    });
    controls.append(button);
    return button;
  });

  const updateControls = () => {
    const offset = Math.abs(track.scrollLeft);
    const travel = track.scrollWidth - track.clientWidth;
    controls.hidden = travel <= 1;
    buttons[0].disabled = offset <= 1;
    buttons[1].disabled = offset >= travel - 1;
  };

  track.addEventListener('scroll', updateControls, { passive: true });
  block.replaceChildren(controls, track);
  updateControls();
  new ResizeObserver(updateControls).observe(track);
}
