/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-product. Base: cards.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .blogCard .claimprocessContent
 * Model (xwalk): container of cards-product-card (image: reference, text: richtext).
 * One row per product: [image | H3 title + bulleted list + CTA link].
 *
 * Each source card is <a href><div.claimprocessImg/><div.claimprocessCardInfo>...<button/></div></a>.
 * A <button> inside <a> is invalid nesting that the HTML parser may flatten, so the
 * parser does NOT walk up to a shared card ancestor. Instead it collects the stable inner
 * wrappers (.claimprocessImg, .claimprocessCardInfo) and pairs them by document order.
 * Slick clones (.slick-cloned) are ignored. The card href is taken from the nearest
 * enclosing link, falling back to the nearest preceding link in document order.
 */
function notCloned(el) {
  return !el.closest('.slick-cloned');
}

function findHref(el, root) {
  const own = el.closest('a[href]');
  if (own && root.contains(own)) return own.getAttribute('href');
  // fallback: last link that starts before this element in document order
  const links = [...root.querySelectorAll('a[href]')];
  let found = null;
  links.forEach((a) => {
    // eslint-disable-next-line no-bitwise
    if (a.compareDocumentPosition(el) & 4 /* FOLLOWING */) found = a;
  });
  return found ? found.getAttribute('href') : null;
}

export default function parse(element, { document }) {
  const infos = [...element.querySelectorAll('.claimprocessCardInfo')].filter(notCloned);
  const images = [...element.querySelectorAll('.claimprocessImg')].filter(notCloned);

  const cells = [];
  infos.forEach((info, index) => {
    const imageFrag = document.createDocumentFragment();
    const imgWrap = images[index];
    const img = imgWrap ? imgWrap.querySelector('img') : null;
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const title = info.querySelector('h3, .cardHeading');
    const lists = [...info.querySelectorAll('ul, ol')];
    const button = info.querySelector('button');
    const href = findHref(info, element);

    const textFrag = document.createDocumentFragment();
    if (title || lists.length) {
      textFrag.appendChild(document.createComment(' field:text '));
      if (title) {
        const h3 = document.createElement('h3');
        h3.textContent = title.textContent.trim();
        textFrag.appendChild(h3);
      }
      lists.forEach((list) => {
        const ul = document.createElement('ul');
        list.querySelectorAll('li').forEach((li) => {
          const text = li.textContent.replace(/\s+/g, ' ').trim();
          if (!text) return;
          const nli = document.createElement('li');
          nli.textContent = text;
          ul.appendChild(nli);
        });
        if (ul.children.length) textFrag.appendChild(ul);
      });
      if (href && !href.startsWith('javascript')) {
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.href = href;
        a.textContent = (button && button.textContent.trim()) || (title && title.textContent.trim()) || href;
        p.appendChild(a);
        textFrag.appendChild(p);
      }
    }

    cells.push([imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-product', cells });
  element.replaceWith(block);
}
