/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-image. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .imageCards .whychooseContent
 * Model (xwalk): container of cards-image-card (image: reference, text: richtext).
 * One row per .whychooseBox slide (slick clones ignored):
 *   [image | H3 title (linked when the card has an href) + short description].
 */
export default function parse(element, { document }) {
  const items = [...element.querySelectorAll('.whychooseBox')]
    .filter((box) => !box.classList.contains('slick-cloned') && !box.closest('.slick-cloned'));

  const cells = [];
  items.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const img = item.querySelector('.whychooseImg img, img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const title = item.querySelector('.cardHeading');
    const descs = [...item.querySelectorAll('.cardDescription, .whychooseSecondryHeading')]
      .filter((el) => el.textContent.trim());
    const link = item.querySelector('a[href]');
    const href = link && link.getAttribute('href');

    const textFrag = document.createDocumentFragment();
    if ((title && title.textContent.trim()) || descs.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (title && title.textContent.trim()) {
        const h3 = document.createElement('h3');
        if (href && !href.startsWith('javascript')) {
          const a = document.createElement('a');
          a.href = href;
          a.textContent = title.textContent.trim();
          h3.appendChild(a);
        } else {
          h3.textContent = title.textContent.trim();
        }
        textFrag.appendChild(h3);
      }
      descs.forEach((d) => {
        const p = document.createElement('p');
        p.textContent = d.textContent.trim();
        textFrag.appendChild(p);
      });
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-image', cells });
  element.replaceWith(block);
}
