/* eslint-disable */
/* global WebImporter */

/**
 * Parser for columns-text-image. Base: columns.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .textBanner .textBanner_container
 * Columns block (xwalk): no field hints. One row: [text column | image column].
 */
export default function parse(element, { document }) {
  const left = element.querySelector('.content-left');
  const right = element.querySelector('.content-right');

  const textCell = [];
  if (left) {
    [...left.children].forEach((child) => {
      if (child.textContent.trim() || child.querySelector('img')) textCell.push(child);
    });
  }

  const imageCell = [];
  const img = (right && right.querySelector('img')) || element.querySelector('img');
  if (img) imageCell.push(img);

  const cells = [[textCell, imageCell]];

  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-text-image', cells });
  element.replaceWith(block);
}
