/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-numbered. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .contentCards .content-cards.swiper
 * Model (xwalk): container of cards-numbered-card (image: reference, text: richtext).
 * One row per .content-info-cards: [image (empty) | number paragraph + H3 + paragraph(s)].
 */
export default function parse(element, { document }) {
  let items = [...element.querySelectorAll('.content-info-cards')];
  if (!items.length) items = [...element.querySelectorAll('.swiper-slide')];

  const cells = [];
  items.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const img = item.querySelector('img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const num = item.querySelector('.red-box-number, .content-cards-number');
    const heading = item.querySelector('.content-cards-title h1, .content-cards-title h2, .content-cards-title h3, .content-cards-title h4, h3, h2, h4');
    const body = item.querySelector('.content-info-cards-content');
    const bodyEls = body
      ? [...body.children].filter((el) => el.textContent.trim() || el.querySelector('img'))
      : [];

    const textFrag = document.createDocumentFragment();
    if ((num && num.textContent.trim()) || heading || bodyEls.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (num && num.textContent.trim()) {
        const p = document.createElement('p');
        p.textContent = num.textContent.trim();
        textFrag.appendChild(p);
      }
      if (heading) {
        const h3 = document.createElement('h3');
        h3.innerHTML = heading.innerHTML.trim();
        textFrag.appendChild(h3);
      }
      bodyEls.forEach((el) => textFrag.appendChild(el));
      if (!bodyEls.length && body && body.textContent.trim()) {
        const p = document.createElement('p');
        p.append(...body.childNodes);
        textFrag.appendChild(p);
      }
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-numbered', cells });
  element.replaceWith(block);
}
