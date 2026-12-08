/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-icon-link. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .cardLayout:has(.cardcta) .fixcardContent
 * Model (xwalk): container of cards-icon-link-card (image: reference, text: richtext).
 * One row per .fixcardBox slide (slick clones ignored): [icon | linked label].
 * The single, non-functional filter chip (sibling .filterBox) is removed so it does
 * not become stray default content.
 */
export default function parse(element, { document }) {
  const wrapper = element.parentElement;
  if (wrapper) {
    wrapper.querySelectorAll(':scope > .headingBox .filterBox').forEach((f) => f.remove());
  }

  const items = [...element.querySelectorAll('.fixcardBox')]
    .filter((box) => !box.classList.contains('slick-cloned') && !box.closest('.slick-cloned'));

  const cells = [];
  items.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const img = item.querySelector('img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const link = item.querySelector('a[href]');
    const labelEl = item.querySelector('.cardHeading, p');
    const label = (labelEl ? labelEl.textContent : (link ? link.textContent : '')).trim();

    const textFrag = document.createDocumentFragment();
    if (label) {
      textFrag.appendChild(document.createComment(' field:text '));
      const p = document.createElement('p');
      const href = link && link.getAttribute('href');
      if (href && !href.startsWith('javascript')) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = label;
        p.appendChild(a);
      } else {
        p.textContent = label;
      }
      textFrag.appendChild(p);
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-icon-link', cells });
  element.replaceWith(block);
}
