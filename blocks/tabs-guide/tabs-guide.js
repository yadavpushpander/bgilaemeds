import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

let blockCount = 0;

function groupCoverageEntries(panel) {
  const titles = 'h3, h4, h5, h6, p:has(> :is(strong, b):only-child)';
  const containers = new Set([...panel.querySelectorAll(titles)]
    .filter((title) => !title.closest('ul, ol'))
    .map((title) => title.parentElement));
  containers.forEach((container) => {
    let grid;
    let entry;
    [...container.children].forEach((child) => {
      const bold = child.firstElementChild;
      const isTitle = child.matches(titles)
        && (child.tagName !== 'P' || child.textContent.trim() === bold.textContent.trim());
      if (isTitle) {
        if (!grid) {
          grid = document.createElement('div');
          grid.className = 'tabs-guide-coverage-entries';
          child.before(grid);
        }
        entry = document.createElement('div');
        entry.className = 'tabs-guide-coverage-entry';
        grid.append(entry);
      }
      if (entry) entry.append(child);
    });
  });
}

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
 * Step-by-step guide tabs: one row per tab (label | panel content with intro,
 * video thumbnail, ordered steps and CTA).
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  blockCount += 1;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-guide-list';
  tablist.setAttribute('role', 'tablist');

  // optional card title: a single-cell row (block "title" field); tab rows have 2+ cells
  let title;
  const titleRow = [...block.children].find((row) => row.children.length === 1);
  if (titleRow && titleRow.textContent.trim()) {
    const cell = titleRow.firstElementChild;
    title = cell.querySelector('h1, h2, h3, h4, h5, h6');
    if (!title) {
      title = document.createElement('h3');
      title.append(...(cell.querySelector('p') || cell).childNodes);
    }
    title.className = 'tabs-guide-title';
    moveInstrumentation(cell, title);
    moveInstrumentation(titleRow, title);
    titleRow.remove();
  }

  const panels = [];
  [...block.children].forEach((row) => {
    const [label, ...content] = [...row.children];
    if (!label || !content.length) {
      row.remove();
      return;
    }
    const index = panels.length;
    const id = `tabs-guide-${blockCount}-panel-${index + 1}`;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-guide-tab';
    button.id = `${id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', id);
    button.textContent = label.textContent.trim() || `Tab ${index + 1}`;
    button.addEventListener('click', () => selectTab(tablist, panels, index));
    tablist.append(button);

    // keep the UE binding of the "title" field on the button that replaces it
    moveInstrumentation(label, button);
    if (label.children.length === 1) moveInstrumentation(label.firstElementChild, button);
    label.remove();
    row.className = 'tabs-guide-panel';
    row.id = id;
    row.setAttribute('role', 'tabpanel');
    row.setAttribute('aria-labelledby', button.id);
    row.querySelectorAll('p').forEach((p) => {
      if (p.querySelector('picture')) p.classList.add('tabs-guide-media');
    });
    row.querySelectorAll('ol').forEach((ol) => ol.classList.add('tabs-guide-steps'));
    if (block.classList.contains('coverage-grid')) groupCoverageEntries(row);
    panels.push(row);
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

  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  block.prepend(tablist);
  if (title) block.prepend(title);
  if (panels.length) selectTab(tablist, panels, 0);
}
