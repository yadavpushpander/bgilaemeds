/* eslint-disable */
/* global WebImporter */

/**
 * Parser for table-bordered. Base: table.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .table .table-wrapper
 * Model (xwalk): container (default filter table-bordered-3-columns) of
 *   table-bordered-col-N rows with column1text..columnNtext (richtext).
 * Rows: header row (thead th) followed by one row per tbody tr.
 */
export default function parse(element, { document }) {
  const table = element.querySelector('table') || element;
  const rows = [...table.querySelectorAll('tr')];
  const width = Math.max(1, ...rows.map((r) => r.querySelectorAll(':scope > th, :scope > td').length));

  function buildCell(source, index) {
    const frag = document.createDocumentFragment();
    if (!source) return frag;
    const blocks = [...source.querySelectorAll(':scope > p, :scope > ul, :scope > ol, :scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6')]
      .filter((el) => el.textContent.trim() || el.querySelector('img'));
    const text = source.textContent.trim();
    if (!blocks.length && !text && !source.querySelector('img')) return frag;
    frag.appendChild(document.createComment(` field:column${index + 1}text `));
    if (blocks.length) {
      blocks.forEach((el) => frag.appendChild(el));
    } else {
      const p = document.createElement('p');
      p.append(...source.childNodes);
      frag.appendChild(p);
    }
    return frag;
  }

  const cells = [];
  rows.forEach((tr) => {
    const sourceCells = [...tr.querySelectorAll(':scope > th, :scope > td')];
    if (!sourceCells.some((c) => c.textContent.trim())) return;
    const row = [];
    for (let i = 0; i < width; i += 1) row.push(buildCell(sourceCells[i], i));
    cells.push(row);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'table-bordered', cells });
  element.replaceWith(block);
}
