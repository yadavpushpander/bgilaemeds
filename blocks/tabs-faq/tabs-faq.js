import { moveInstrumentation } from '../../scripts/scripts.js';
import { addBlockSchema, schemaText } from '../../scripts/schema.js';

let blockCount = 0;

function selectTab(tablist, panels, index, focus = false) {
  [...tablist.children].forEach((btn, i) => {
    const active = i === index;
    btn.setAttribute('aria-selected', active);
    btn.tabIndex = active ? 0 : -1;
    if (active && focus) btn.focus();
  });
  panels.forEach((panel, i) => panel.setAttribute('aria-hidden', i !== index));
}

/**
 * Moves UE instrumentation from a discarded cell (and its only child element,
 * where xwalk puts the binding of plain text fields) to its replacement.
 * @param {Element} cell the source cell
 * @param {Element} target the element that replaces it
 */
function moveCellInstrumentation(cell, target) {
  if (!cell) return;
  moveInstrumentation(cell, target);
  if (cell.children.length === 1) moveInstrumentation(cell.firstElementChild, target);
}

function buildItem(question, answerNodes) {
  const details = document.createElement('details');
  details.className = 'tabs-faq-item';
  const summary = document.createElement('summary');
  summary.className = 'tabs-faq-question';
  summary.append(...question);
  const answer = document.createElement('div');
  answer.className = 'tabs-faq-answer';
  answer.append(...answerNodes);
  details.append(summary, answer);
  return details;
}

function isQuestion(el) {
  if (/^H[2-6]$/.test(el.tagName)) return true;
  if (el.tagName !== 'P' || el.children.length !== 1) return false;
  const only = el.firstElementChild;
  return only.tagName === 'STRONG' && only.textContent.trim() === el.textContent.trim();
}

/**
 * Splits a rich-text panel cell into question/answer items. A question is a
 * heading (h2-h6) or a paragraph holding only bold text; everything after it,
 * up to the next question, is its answer.
 * @param {Element} cell the panel content cell
 * @returns {Element[]} intro elements followed by details items
 */
function splitQuestions(cell) {
  const out = [];
  let current = null;
  [...cell.children].forEach((el) => {
    if (isQuestion(el)) {
      const nodes = el.tagName === 'P' ? [...el.firstElementChild.childNodes] : [...el.childNodes];
      current = buildItem(nodes, []);
      moveInstrumentation(el, current);
      out.push(current);
    } else if (current) {
      current.querySelector('.tabs-faq-answer').append(el);
    } else {
      el.classList.add('tabs-faq-intro');
      out.push(el);
    }
  });
  return out;
}

/**
 * FAQ tabs. Each row is one question: tab label | question | answer. Rows that
 * share a tab label (or leave it empty) are grouped into the same panel. A row
 * with only tab label | rich text is split into questions by headings/bold lines.
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  blockCount += 1;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-faq-list';
  tablist.setAttribute('role', 'tablist');

  const panels = [];
  const byLabel = new Map();
  let lastLabel = null;

  const panelFor = (labelText, labelCell) => {
    if (byLabel.has(labelText)) return byLabel.get(labelText);
    const index = panels.length;
    const id = `tabs-faq-${blockCount}-panel-${index + 1}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-faq-tab';
    button.id = `${id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', id);
    button.textContent = labelText;
    // the first row of a group carries the label; later rows may leave it empty
    if (labelCell?.textContent.trim() === labelText) moveCellInstrumentation(labelCell, button);
    button.addEventListener('click', () => selectTab(tablist, panels, index));
    tablist.append(button);

    const panel = document.createElement('div');
    panel.className = 'tabs-faq-panel';
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panels.push(panel);
    byLabel.set(labelText, panel);
    return panel;
  };

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const labelText = cells[0]?.textContent.trim() || lastLabel;
    if (!labelText || cells.length < 2) {
      row.remove();
      return;
    }
    lastLabel = labelText;
    const panel = panelFor(labelText, cells[0]);

    if (cells.length >= 3) {
      const [, question, answer] = cells;
      if (question.textContent.trim() !== '') {
        const qNodes = question.children.length === 1
          ? [...question.firstElementChild.childNodes] : [...question.childNodes];
        const item = buildItem(qNodes, [...answer.childNodes]);
        moveInstrumentation(row, item);
        moveCellInstrumentation(question, item.querySelector('.tabs-faq-question'));
        moveInstrumentation(answer, item.querySelector('.tabs-faq-answer'));
        panel.append(item);
      }
    } else {
      panel.append(...splitQuestions(cells[1]));
    }
    row.remove();
  });

  tablist.addEventListener('keydown', (e) => {
    const current = [...tablist.children].indexOf(document.activeElement);
    if (current < 0) return;
    const last = panels.length - 1;
    const keys = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    selectTab(tablist, panels, keys[e.key], true);
  });

  // one open answer at a time within each tab
  panels.forEach((p, i) => p.querySelectorAll('details').forEach((d) => {
    d.setAttribute('name', `tabs-faq-${blockCount}-${i}`);
  }));
  block.replaceChildren(tablist, ...panels);
  if (panels.length) selectTab(tablist, panels, 0);

  // FAQPage schema from every question in every tab (source: live FAQPage JSON-LD)
  const questions = [...block.querySelectorAll('.tabs-faq-item')]
    .map((item) => ({
      '@type': 'Question',
      name: schemaText(item.querySelector('.tabs-faq-question')),
      acceptedAnswer: { '@type': 'Answer', text: schemaText(item.querySelector('.tabs-faq-answer')) },
    }))
    .filter((q) => q.name && q.acceptedAnswer.text);
  if (questions.length) {
    addBlockSchema(block, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions });
  }
}
