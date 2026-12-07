import { moveInstrumentation } from '../../scripts/scripts.js';

const MARKS = {
  '✔': 'yes', '✔️': 'yes', '✓': 'yes', '✖': 'no', '✖️': 'no', '✗': 'no', '✘': 'no',
};

/**
 * Bordered table: the first row is the header unless the block has the no-header class.
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  const header = !block.classList.contains('no-header');

  // rows can have more fields than the table uses: drop columns that are empty in every row
  const rows = [...block.children];
  const width = Math.max(0, ...rows.map((row) => row.children.length));
  // clear untouched row-template placeholders ("Column4" in column 4)
  rows.forEach((row) => [...row.children].forEach((cell, col) => {
    if (!cell.querySelector('img, picture') && cell.textContent.trim() === `Column${col + 1}`) {
      cell.replaceChildren();
    }
  }));
  const isEmpty = (cell) => !cell || (!cell.textContent.trim() && !cell.querySelector('img, picture'));
  for (let col = width - 1; col >= 0; col -= 1) {
    if (rows.every((row) => isEmpty(row.children[col]))) {
      rows.forEach((row) => row.children[col]?.remove());
    }
  }

  [...block.children].forEach((row, i) => {
    const tr = document.createElement('tr');
    moveInstrumentation(row, tr);
    const isHead = i === 0 && header;
    [...row.children].forEach((cell) => {
      const td = document.createElement(isHead ? 'th' : 'td');
      if (isHead) td.setAttribute('scope', 'col');
      moveInstrumentation(cell, td);
      td.append(...cell.childNodes);
      tr.append(td);
    });
    if (isHead) thead.append(tr);
    else tbody.append(tr);
  });

  // a cell (or paragraph) holding only ✔ or ✖ shows a green tick / red cross icon
  tbody.querySelectorAll('td, td p').forEach((node) => {
    const mark = node.textContent.trim();
    const type = MARKS[mark];
    if (!type || node.children.length) return;
    const icon = document.createElement('span');
    icon.className = `table-bordered-mark ${type}`;
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', type === 'yes' ? 'Yes' : 'No');
    icon.textContent = mark;
    node.replaceChildren(icon);
  });

  if (thead.children.length) table.append(thead);
  table.append(tbody);
  const wrapper = document.createElement('div');
  wrapper.className = 'table-bordered-scroll';
  wrapper.append(table);
  block.replaceChildren(wrapper);
}
