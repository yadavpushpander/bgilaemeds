import { isAuthorHost } from '../../scripts/session.js';
import { isFirstVisit, scrollPercent } from '../../scripts/first-visit.js';

/* live wording (Adobe Target activity 812922), used for fields the author leaves empty */
const defaults = {
  eyebrow: 'Healthcare Plans',
  heading: 'Starting from ₹15/day*',
  label: 'Get Quote',
  href: 'https://www.bajajgeneralinsurance.com/health-buy/sign-in',
};
const showAt = 1; // % of the page scrolled, as on live

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function pushEvent(linkName) {
  window.adobeDataLayer = window.adobeDataLayer || [];
  window.adobeDataLayer.push({
    event: 'targetClick',
    eventInfo: { eventName: 'targetClick' },
    linkInfo: { linkName, linkPosition: 'sticky header' },
  });
}

/**
 * Sticky Get Quote bar under the header, shown once the visitor starts scrolling
 * (hidden again at the very top). First visit only, as on live.
 * Rows (all optional): 1. small line, 2. main line, 3. button link.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const [eyebrowRow, headingRow, linkRow] = [...block.children];
  const link = linkRow?.querySelector('a[href]');
  const eyebrow = eyebrowRow?.textContent.trim() || defaults.eyebrow;
  const heading = headingRow?.textContent.trim() || defaults.heading;

  const label = (link || linkRow)?.textContent.trim() || defaults.label;
  const cta = el('a', 'sticky-quote-cta', label);
  cta.href = link?.href || defaults.href;
  cta.addEventListener('click', () => pushEvent('sticky get quote'));
  const bar = el(
    'div',
    'sticky-quote-bar',
    el('div', 'sticky-quote-text', el('p', 'sticky-quote-eyebrow', eyebrow), el('p', 'sticky-quote-heading', heading)),
    cta,
  );
  block.replaceChildren(bar);

  // authors edit the bar in place; visitors see it only on their first visit
  if (isAuthorHost) {
    block.classList.add('is-static');
    return;
  }
  if (!isFirstVisit()) {
    block.hidden = true;
    return;
  }
  const update = () => bar.classList.toggle('is-visible', scrollPercent() >= showAt);
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}
