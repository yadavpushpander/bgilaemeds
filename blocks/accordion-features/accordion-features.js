import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Builds the summary content: first element is the item title, the rest are subtitles.
 * @param {Element} label the label cell
 * @returns {Element} summary element
 */
function buildSummary(label) {
  const summary = document.createElement('summary');
  summary.className = 'accordion-features-item-label';
  // keep the UE binding of the "summary" richtext cell, which is discarded
  moveInstrumentation(label, summary);
  const elements = [...label.children];
  if (elements.length === 0) {
    const title = document.createElement('span');
    title.className = 'accordion-features-item-title';
    title.append(...label.childNodes);
    summary.append(title);
    return summary;
  }
  elements.forEach((el, i) => {
    const span = document.createElement('span');
    span.className = i === 0 ? 'accordion-features-item-title' : 'accordion-features-item-subtitle';
    moveInstrumentation(el, span);
    span.append(...el.childNodes);
    summary.append(span);
  });
  return summary;
}

/**
 * Key-features accordion: one row per item (label + subtitle | content).
 * Single-cell rows are kept as intro text.
 * @param {Element} block the block element
 */
let groupCount = 0;

export default function decorate(block) {
  // shared name makes the items exclusive: opening one closes the others
  groupCount += 1;
  const group = `accordion-features-${groupCount}`;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const emptyBody = cells.length > 1
      && !cells[1].textContent.trim() && !cells[1].querySelector('picture, img');
    if (cells.length < 2 || emptyBody) {
      if (emptyBody) cells[1].remove();
      row.className = 'accordion-features-intro';
      return;
    }
    const [label, body] = cells;
    const summary = buildSummary(label);
    body.className = 'accordion-features-item-body';
    const details = document.createElement('details');
    moveInstrumentation(row, details);
    details.className = 'accordion-features-item';
    details.setAttribute('name', group);
    details.append(summary, body);
    row.replaceWith(details);
  });

  const hero = block.parentElement?.previousElementSibling?.querySelector(':scope > .hero-product');
  const quote = hero?.querySelector('.hero-product-quote-form, .hero-product-quote-cta');
  if (quote) {
    if (!quote.matches('form')) quote.classList.add('accordion-features-cta');
    block.prepend(quote);
  }
}
