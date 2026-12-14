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
