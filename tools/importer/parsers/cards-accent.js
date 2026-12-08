/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-accent. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .sliderCards .cards.swiper
 * Model (xwalk): container of cards-accent-card (image: reference, text: richtext).
 * One row per .info-card: [image (empty) | H3 + paragraph]. The decorative accent span is dropped.
 */
export default function parse(element, { document }) {
  let items = [...element.querySelectorAll('.info-card')];
  if (!items.length) items = [...element.querySelectorAll('.swiper-slide')];
  items = items.filter((item) => !item.classList.contains('swiper-slide-duplicate'));

  const cells = [];
  items.forEach((item) => {
    const imageFrag = document.createDocumentFragment();
    const img = item.querySelector('img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const textFrag = document.createDocumentFragment();
    const heading = item.querySelector('h1, h2, h3, h4, h5, h6');
    const paras = [...item.querySelectorAll('p, ul, ol')]
      .filter((el) => el.textContent.trim())
      .filter((el, _, arr) => !arr.some((o) => o !== el && o.contains(el)));
    if (heading || paras.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (heading) {
        const h3 = document.createElement('h3');
        h3.textContent = heading.textContent.trim();
        textFrag.appendChild(h3);
      }
      paras.forEach((el) => textFrag.appendChild(el));
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-accent', cells });
  element.replaceWith(block);
}
