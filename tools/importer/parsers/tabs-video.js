/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-video. Base: tabs.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .videoLayout .wrapperfull
 * Model (xwalk): container of tabs-video-item
 *   (title: text, image: reference, imageAlt: collapsed, text: richtext).
 * One row per video tile: [tab label | poster image | caption].
 * Tab labels come from the filter buttons outside the block (.videoLayout .filters button).
 * Only the active filter's tiles are present in the source DOM, so every tile is assigned
 * the active (or first) label, written on the first row only (empty labels join the
 * previous panel per the block contract). The filter bar is removed so it does not become default content.
 * Slick clones are ignored; the empty Hindi slider contributes no rows.
 */
export default function parse(element, { document }) {
  const layout = element.closest('.videoLayout');
  const filterBar = layout ? layout.querySelector('.filters') : null;
  let label = '';
  if (filterBar) {
    const buttons = [...filterBar.querySelectorAll('button')];
    const active = buttons.find((b) => b.classList.contains('active')) || buttons[0];
    label = active ? active.textContent.trim() : '';
    filterBar.remove();
  }

  const tiles = [...element.querySelectorAll('.insuransesamjoBox')]
    .filter((box) => !box.classList.contains('slick-cloned') && !box.closest('.slick-cloned'));

  const cells = [];
  tiles.forEach((tile, index) => {
    // Label only on the first row: rows with an empty label join the previous panel
    const titleFrag = document.createDocumentFragment();
    if (label && index === 0) {
      titleFrag.appendChild(document.createComment(' field:title '));
      titleFrag.appendChild(document.createTextNode(label));
    }

    const imageFrag = document.createDocumentFragment();
    const img = tile.querySelector('img.videoThumb, .insuransesamjoImg img, img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const textFrag = document.createDocumentFragment();
    const caption = tile.querySelector('.insuransesamjoHeading .cardHeading, .cardHeading, .insuransesamjoHeading');
    const link = tile.querySelector('a[href]:not([href^="javascript"])');
    if (caption && caption.textContent.trim()) {
      textFrag.appendChild(document.createComment(' field:text '));
      const p = document.createElement('p');
      if (link) {
        const a = document.createElement('a');
        a.href = link.getAttribute('href');
        a.textContent = caption.textContent.trim();
        p.appendChild(a);
      } else {
        p.textContent = caption.textContent.trim();
      }
      textFrag.appendChild(p);
    }

    cells.push([titleFrag, imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-video', cells });
  element.replaceWith(block);
}
