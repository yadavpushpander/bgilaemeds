import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { addBlockSchema, schemaText } from '../../scripts/schema.js';
import { bindVideo, getPlayerSource, readVideoConsentCopy } from '../../scripts/video-player.js';

let blockCount = 0;

function bindGuideVideo(panel, block, copy, tabTitle, videoCell) {
  const authoredUrl = videoCell?.querySelector('a[href]')?.href || videoCell?.textContent.trim();
  const hasVideoField = authoredUrl && getPlayerSource(authoredUrl);
  if (hasVideoField) videoCell.remove();

  const picture = panel.querySelector('picture');
  if (!picture) return;
  const posterLink = picture.closest('a[href]');
  const candidates = [...panel.querySelectorAll('a[href]')];
  const existingLink = candidates.find((candidate) => {
    const paragraph = candidate.closest('p');
    return (candidate === posterLink || (paragraph
      && paragraph.textContent.trim() === candidate.textContent.trim()))
      && getPlayerSource(candidate.href);
  });
  const link = hasVideoField ? existingLink || document.createElement('a') : existingLink;
  if (!link) return;
  if (hasVideoField) {
    link.href = authoredUrl;
    moveInstrumentation(videoCell, link);
  }

  const poster = posterLink || picture;
  let media = poster.closest('.tabs-guide-media');
  if (!media) {
    media = document.createElement('div');
    media.className = 'tabs-guide-media';
    poster.before(media);
    media.append(poster);
  }
  if (!media.contains(link)) {
    const paragraph = link.closest('p');
    media.append(link);
    if (paragraph && !paragraph.textContent.trim() && !paragraph.querySelector('picture, img, a')) {
      paragraph.remove();
    }
  }
  link.classList.remove('button');
  link.classList.add('tabs-guide-video-link');
  link.setAttribute('aria-label', link.textContent.trim() || `Play video: ${tabTitle}`);
  bindVideo(link, block, copy, { enableSharing: true });
}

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

/**
 * HowTo schema, one per tab whose panel has numbered steps (source: live HowTo JSON-LD).
 * @param {Element} tablist the tab buttons
 * @param {Element[]} panels the tab panels
 * @returns {object[]} HowTo items
 */
/**
 * Reads and removes the optional block field "howto-names" (key-value row): one full
 * HowTo name per line, in tab order.
 * @returns {string[]} the names (empty strings fall back to the tab label)
 */
function readHowToNames(block) {
  const row = [...block.children].find((r) => r.children.length === 2
    && r.firstElementChild.textContent.trim() === 'howto-names');
  if (!row) return [];
  // lines come as <p>/<li> elements, <br>-separated text or plain new lines
  const cell = row.lastElementChild.cloneNode(true);
  cell.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
  const blocks = [...cell.querySelectorAll('p, li')];
  const parts = blocks.length
    ? blocks.flatMap((el) => el.textContent.split(/\r?\n/))
    : cell.textContent.split(/\r?\n/);
  row.remove();
  return parts.map((s) => s.replace(/\s+/g, ' ').trim());
}

function buildHowTo(tablist, panels, names = []) {
  return panels.map((panel, i) => {
    const steps = [...(panel.querySelector('ol.tabs-guide-steps')?.children || [])]
      .map((li) => schemaText(li))
      .filter(Boolean)
      .map((text, index) => ({
        '@type': 'HowToStep', position: index + 1, name: text, text,
      }));
    if (!steps.length) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: names[i] || schemaText(tablist.children[i]),
      step: steps,
    };
  }).filter(Boolean);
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
  const consentCopy = readVideoConsentCopy(block);
  const howToNames = readHowToNames(block);
  const tablist = document.createElement('div');
  tablist.className = 'tabs-guide-list';
  tablist.setAttribute('role', 'tablist');

  // optional card title: a single-cell row (block "title" field); tab rows have 2+ cells
  let title;
  const titleRow = [...block.children].find((row) => row.children.length === 1
    || (row.children.length === 2 && row.firstElementChild.textContent.trim() === 'title'));
  const cell = titleRow?.lastElementChild;
  if (cell?.textContent.trim()) {
    title = cell.querySelector('h1, h2, h3, h4, h5, h6');
    if (!title) {
      title = document.createElement('h3');
      title.append(...(cell.querySelector('p') || cell).childNodes);
    }
    title.className = 'tabs-guide-title';
    moveInstrumentation(cell, title);
    moveInstrumentation(titleRow, title);
  }
  titleRow?.remove();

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
    bindGuideVideo(row, block, consentCopy, button.textContent, content[1]);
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
  if (!block.classList.contains('coverage-grid')) addBlockSchema(block, buildHowTo(tablist, panels, howToNames));

  const section = block.closest('.section');
  if (section && window.IntersectionObserver) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        section.classList.toggle('in-view', entry.isIntersecting);
      });
    });
    io.observe(section);
  } else if (section) {
    section.classList.add('in-view');
  }
}
