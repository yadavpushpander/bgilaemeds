/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-big-number. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .listCards .num-block
 * Model (xwalk): container of cards-big-number-card (image: reference, text: richtext).
 * One row per li.num-row (covers both li.num-row and li.num-row.more-list-show):
 *   [image (empty) | number paragraph + bold lead-in + description].
 * The "Read More" toggle link (javascript:) is dropped.
 */
export default function parse(element, { document }) {
  const items = [...element.querySelectorAll('li.num-row')];
  const fallback = items.length ? items : [...element.querySelectorAll(':scope > ul > li')];

  const cells = [];
  fallback.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const img = item.querySelector('img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const textFrag = document.createDocumentFragment();
    const num = item.querySelector('.num-txt');
    const contents = [...item.querySelectorAll('.num-cont, p')].filter((p, i, arr) => arr.indexOf(p) === i && !p.closest('.num-txt'));
    const unique = contents.filter((p) => !contents.some((o) => o !== p && o.contains(p)));
    if ((num && num.textContent.trim()) || unique.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (num && num.textContent.trim()) {
        const p = document.createElement('p');
        p.textContent = num.textContent.trim();
        textFrag.appendChild(p);
      }
      unique.forEach((p) => textFrag.appendChild(p));
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-big-number', cells });
  element.replaceWith(block);
}
