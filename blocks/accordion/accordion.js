import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  [...block.children].forEach((row) => {
    const [title, ...content] = row.children;
    if (!title?.textContent.trim()) return;

    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = title.textContent.trim();
    moveInstrumentation(title, summary);
    details.append(summary, ...content);
    moveInstrumentation(row, details);
    row.replaceWith(details);
  });
}
