/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-text-grid. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .inclusionExclusion .only-one-inclusion
 * Model (xwalk): container of cards-text-grid-card (image: reference, text: richtext).
 * One row per ul.inclusiongreen > li: [image (empty) | H3 + paragraph].
 */
export default function parse(element, { document }) {
  let items = [...element.querySelectorAll('ul.inclusiongreen > li')];
  if (!items.length) items = [...element.querySelectorAll('ul > li')];

  const cells = [];
  items.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const img = item.querySelector('img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const textFrag = document.createDocumentFragment();
    const content = [...item.querySelectorAll('h1, h2, h3, h4, h5, h6, p, ul, ol')]
      .filter((el) => el.textContent.trim())
      .filter((el, _, arr) => !arr.some((o) => o !== el && o.contains(el)));
    if (content.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      content.forEach((el) => textFrag.appendChild(el));
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-text-grid', cells });
  element.replaceWith(block);
}
