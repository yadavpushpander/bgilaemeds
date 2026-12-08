/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-product. Base: hero.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .product-overview .product_over
 * Model (xwalk): image (reference), imageAlt (collapsed), text (richtext).
 * Rows: [image] / [H1 + Get Quote CTA].
 * The Get Quote CTA lives in the sibling key-features panel
 * (.product-overview .myhealth-right-box .ctabody). The accordion-features parser
 * moves it into this element (or into the already-built hero table), so this
 * parser only reads a CTA found inside its own element.
 * The eyebrow p.simplifly-title stays default content.
 */
export default function parse(element, { document }) {
  // Main illustration (skip the decorative arrow image next to the title)
  const image = element.querySelector('.myhealth-left-box img, img.travel-banner-img')
    || element.querySelector('img:not(.discover-arrow)');

  const heading = element.querySelector('h1, .discover-title, h2');

  // CTA: present only when accordion-features already moved it here
  const ctaLink = element.querySelector('.ctabody a[href]');

  const cells = [];

  const imageFrag = document.createDocumentFragment();
  if (image) {
    imageFrag.appendChild(document.createComment(' field:image '));
    imageFrag.appendChild(image);
  }
  cells.push([imageFrag]);

  const textFrag = document.createDocumentFragment();
  if (heading || ctaLink) {
    textFrag.appendChild(document.createComment(' field:text '));
    if (heading) {
      const h1 = document.createElement('h1');
      h1.textContent = heading.textContent.trim();
      textFrag.appendChild(h1);
    }
    if (ctaLink) {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = ctaLink.getAttribute('href');
      a.textContent = ctaLink.textContent.trim();
      p.appendChild(a);
      textFrag.appendChild(p);
    }
  }
  cells.push([textFrag]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-product', cells });
  element.replaceWith(block);
}
