/*
 * Bottom Marquee: green notice strip fixed to the bottom of the page, scrolling right to left
 * (same as the live site). The text comes from the block's "Notice text" field; an empty
 * field hides the strip.
 */

export default function decorate(block) {
  const cell = block.querySelector(':scope > div > div');
  const text = document.createElement('div');
  text.className = 'bottom-marquee-text';
  if (cell) text.append(...cell.childNodes);
  const hasText = text.textContent.trim() !== '';

  const track = document.createElement('div');
  track.className = 'bottom-marquee-track';
  track.append(text);

  // keep the field's row so Universal Editor can still edit it
  const row = block.firstElementChild;
  if (row) {
    row.className = 'bottom-marquee-row';
    row.replaceChildren(track);
  } else {
    block.append(track);
  }

  block.setAttribute('role', 'marquee');
  block.setAttribute('aria-label', 'Notice');
  block.hidden = !hasText;
}
