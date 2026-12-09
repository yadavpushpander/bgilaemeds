/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-product. Base: hero.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .product-overview .product_over
 * Model (xwalk, key-value): key-value, image (reference, imageAlt collapsed), text (richtext),
 * quoteLink (+ quoteLinkText) and the quote-* form labels.
 * Key-value blocks are converted row by row in model order, one value per row and without
 * field hints, so the rows are: key-value | true, image | picture, text | H1.
 * quoteLink is left blank on purpose: a blank link makes the block show the quote form
 * (which the key-features panel then hosts) instead of a Get Quote button; the
 * accordion-features parser drops the source's Get Quote CTA for the same reason.
 * The eyebrow p.simplifly-title stays default content.
 */
export default function parse(element, { document }) {
  // Main illustration (skip the decorative arrow image next to the title)
  const image = element.querySelector('.myhealth-left-box img, img.travel-banner-img')
    || element.querySelector('img:not(.discover-arrow)');

  const heading = element.querySelector('h1, .discover-title, h2');

  const imageCell = document.createDocumentFragment();
  if (image) imageCell.appendChild(image);

  const textCell = document.createDocumentFragment();
  if (heading) {
    const h1 = document.createElement('h1');
    h1.textContent = heading.textContent.trim();
    textCell.appendChild(h1);
  }

  const cells = [
    ['key-value', 'true'],
    ['image', imageCell],
    ['text', textCell],
  ];

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-product', cells });
  element.replaceWith(block);
}
