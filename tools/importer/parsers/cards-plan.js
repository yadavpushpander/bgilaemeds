/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-plan. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .tilePack .diffcoverageBoxes
 * Model (xwalk): container of cards-plan-card (image: reference, text: richtext).
 * One row per .innerBoxes slide (slick clones ignored):
 *   [plan icon | H3 title + optional *badge* + bulleted features + CTA link].
 * The wishlist heart (data-URI svg) and hidden inputs are dropped.
 */
export default function parse(element, { document }) {
  const items = [...element.querySelectorAll('.innerBoxes')]
    .filter((box) => !box.classList.contains('slick-cloned') && !box.closest('.slick-cloned'));

  const cells = [];
  items.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const icon = item.querySelector('.iconBoxes img');
    if (icon) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(icon);
    }

    const title = item.querySelector('.cardHeading, .contentHeading p, h3');
    const badge = item.querySelector('.boxTag .tagHeading, .tagHeading');
    const features = [...item.querySelectorAll('.contentDiv ul > li, ul > li')]
      .filter((li, i, arr) => arr.indexOf(li) === i && li.textContent.trim());
    const cta = item.querySelector('a.coverageCta[href], .contentDiv > a[href]');

    const textFrag = document.createDocumentFragment();
    if (title || features.length || cta) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (title) {
        const h3 = document.createElement('h3');
        h3.textContent = title.textContent.trim();
        textFrag.appendChild(h3);
      }
      if (badge && badge.textContent.trim()) {
        const p = document.createElement('p');
        const em = document.createElement('em');
        em.textContent = badge.textContent.trim();
        p.appendChild(em);
        textFrag.appendChild(p);
      }
      if (features.length) {
        const ul = document.createElement('ul');
        features.forEach((li) => {
          const nli = document.createElement('li');
          nli.textContent = li.textContent.trim();
          ul.appendChild(nli);
        });
        textFrag.appendChild(ul);
      }
      if (cta) {
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.href = cta.getAttribute('href');
        a.textContent = cta.textContent.trim();
        p.appendChild(a);
        textFrag.appendChild(p);
      }
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-plan', cells });
  element.replaceWith(block);
}
