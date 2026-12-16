import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * Cards that each hold a title and a list.
 * Each row is one card: cell 1 = card title (optional), cell 2 = rich text with a list.
 * A numbered list (<ol>) shows circled numbers, a bulleted list (<ul>) shows dots.
 * Text after the list (or with no list at all) is kept as card text.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const cards = document.createElement('ul');
  cards.className = 'cards-list-cards';

  [...block.children].forEach((row) => {
    const card = document.createElement('li');
    moveInstrumentation(row, card);
    const cells = [...row.children];
    const bodyCell = cells.length > 1 ? cells[cells.length - 1] : cells[0];
    const titleCell = cells.length > 1 ? cells[0] : null;

    if (titleCell && titleCell.textContent.trim()) {
      let title = titleCell.querySelector('h1, h2, h3, h4, h5, h6');
      if (!title) {
        title = document.createElement('h3');
        title.append(...(titleCell.querySelector('p') || titleCell).childNodes);
      }
      title.className = 'cards-list-title';
      moveInstrumentation(titleCell, title);
      card.append(title);
    }

    if (bodyCell) {
      const body = document.createElement('div');
      body.className = 'cards-list-body';
      moveInstrumentation(bodyCell, body);
      while (bodyCell.firstChild) body.append(bodyCell.firstChild);
      body.querySelectorAll('a[href=""]').forEach((link) => link.replaceWith(...link.childNodes));
      body.querySelectorAll(':scope > ol, :scope > ul').forEach((list) => {
        list.classList.add(list.tagName === 'OL' ? 'cards-list-steps' : 'cards-list-points');
      });
      if (body.textContent.trim() || body.children.length) card.append(body);
    }

    if (card.children.length) cards.append(card);
  });

  block.classList.toggle('single', cards.children.length === 1);
  block.replaceChildren(cards);
}
