import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const rows = [...block.children];
  if (!rows.length || !rows[0].children.length) return;

  const table = document.createElement('table');
  const head = table.createTHead();
  const body = table.createTBody();
  const columnCount = Math.max(...rows.map((row) => row.children.length));

  rows.forEach((row, rowIndex) => {
    const headerRow = rowIndex === 0;
    const tr = (headerRow ? head : body).insertRow();
    moveInstrumentation(row, tr);
    const cells = [...row.children];

    for (let column = 0; column < columnCount; column += 1) {
      const heading = headerRow || column === 0;
      const cell = document.createElement(heading ? 'th' : 'td');
      if (heading) cell.scope = headerRow ? 'col' : 'row';
      const source = cells[column];
      if (source) {
        moveInstrumentation(source, cell);
        cell.append(...source.childNodes);
      }
      tr.append(cell);
    }
  });

  const region = document.createElement('div');
  region.className = 'comparison-table-scroll';
  region.setAttribute('role', 'region');
  region.setAttribute('aria-label', 'Plan comparison');
  region.tabIndex = 0;
  region.append(table);
  block.replaceChildren(region);
}
