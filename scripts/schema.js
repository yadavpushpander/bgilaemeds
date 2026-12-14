/**
 * Block-level structured data (JSON-LD), built from the block's own authored content
 * so the schema always matches what the visitor sees.
 */

import { getMetadata } from './aem.js';

/**
 * Collapses whitespace in an element's visible text.
 * @param {Element} el the element
 * @returns {string} the cleaned text
 */
export function schemaText(el) {
  return (el?.textContent || '').replace(/\s+/g, ' ').trim();
}

/**
 * Adds (or replaces) the block's JSON-LD script.
 * @param {Element} block the block element the schema belongs to
 * @param {object|object[]} data the schema.org data
 */
export function addBlockSchema(block, data) {
  const items = [].concat(data).filter(Boolean);
  block.querySelector(':scope > script[type="application/ld+json"]')?.remove();
  if (!items.length) return;
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(items.length === 1 ? items[0] : items);
  block.append(script);
}

/**
 * Page-level structured data: the page property "Page Schema (JSON-LD)" is published as
 * <meta name="json-ld">; it becomes a JSON-LD script in the head.
 */
export function addPageSchema() {
  const raw = getMetadata('json-ld');
  if (!raw || document.head.querySelector('script[data-page-schema]')) return;
  try {
    const data = JSON.parse(raw);
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.pageSchema = '';
    script.textContent = JSON.stringify(data);
    document.head.append(script);
    document.head.querySelector('meta[name="json-ld"]')?.remove();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('Page Schema (JSON-LD) is not valid JSON', e);
  }
}

/**
 * Page-level ItemList of the plans shown on the page, built from every plan card
 * (cards-plan block): card heading as the name, its "Know More" link as the URL.
 * Named after the page H1, e.g. "Health Insurance Plans". Runs once all sections are loaded.
 */
export function addPlanListSchema() {
  if (document.head.querySelector('script[data-plan-schema]')) return;
  const seen = new Set();
  const plans = [...document.querySelectorAll('main .cards-plan li')].map((card) => {
    const name = schemaText(card.querySelector('h2, h3, h4, h5, h6'));
    const links = [...card.querySelectorAll('a[href]')];
    const link = links.find((a) => /know more/i.test(a.textContent)) || links[0];
    if (!name || !link) return null;
    const url = new URL(link.getAttribute('href'), window.location.href).href;
    if (seen.has(url)) return null;
    seen.add(url);
    return { name, url };
  }).filter(Boolean);
  if (!plans.length) return;
  const h1 = schemaText(document.querySelector('main h1'));
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.dataset.planSchema = '';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: h1 ? `${h1} Plans` : 'Plans',
    itemListElement: plans.map(({ name, url }, i) => ({
      '@type': 'ListItem', position: i + 1, name, url,
    })),
  });
  document.head.append(script);
}
