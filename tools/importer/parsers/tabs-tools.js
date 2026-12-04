/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-tools. Base: tabs.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .cardLayout:not(:has(.cardcta)) .fixcardContent
 * Model (xwalk): container of tabs-tools-item
 *   (title: text, image: reference, imageAlt: collapsed, text: richtext).
 * One row per tile: [tab label | icon | linked label].
 * Tab labels come from the filter buttons outside the block (.cardLayout .filterfixcardbtn li).
 * The source DOM carries no per-tile category, so every tile is listed under the active
 * (or first) filter, e.g. "All"; the label is written on the first row only (empty labels
 * join the previous panel per the block contract). The filter bar is removed so it does
 * not become default content. Slick clones are ignored.
 */
export default function parse(element, { document }) {
  const layout = element.closest('.cardLayout');
  const filterList = layout ? layout.querySelector('.filterfixcardbtn') : null;
  let label = '';
  if (filterList) {
    const buttons = [...filterList.querySelectorAll('li')];
    const active = buttons.find((li) => li.classList.contains('active') || li.querySelector('.active')) || buttons[0];
    label = active ? active.textContent.trim() : '';
    const box = filterList.closest('.filterBox') || filterList;
    box.remove();
  }

  const tiles = [...element.querySelectorAll('.fixcardBox')]
    .filter((box) => !box.classList.contains('slick-cloned') && !box.closest('.slick-cloned'));

  const cells = [];
  tiles.forEach((tile, index) => {
    const titleFrag = document.createDocumentFragment();
    if (label && index === 0) {
      titleFrag.appendChild(document.createComment(' field:title '));
      titleFrag.appendChild(document.createTextNode(label));
    }

    const imageFrag = document.createDocumentFragment();
    const img = tile.querySelector('img');
    if (img) {
      imageFrag.appendChild(document.createComment(' field:image '));
      imageFrag.appendChild(img);
    }

    const link = tile.querySelector('a[href]');
    const labelEl = tile.querySelector('.cardHeading, p');
    const text = (labelEl ? labelEl.textContent : (link ? link.textContent : '')).trim();

    const textFrag = document.createDocumentFragment();
    if (text) {
      textFrag.appendChild(document.createComment(' field:text '));
      const p = document.createElement('p');
      const href = link && link.getAttribute('href');
      if (href && !href.startsWith('javascript')) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        p.appendChild(a);
      } else {
        p.textContent = text;
      }
      textFrag.appendChild(p);
    }

    cells.push([titleFrag, imageFrag, textFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-tools', cells });
  element.replaceWith(block);
}
