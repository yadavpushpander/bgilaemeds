import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { createSlideAnimation } from '../../scripts/slider-autoplay.js';
import initSlider from '../../scripts/slider.js';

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
  if (!cell || !target) return;
  moveInstrumentation(cell, target);
  if (cell.children.length === 1) moveInstrumentation(cell.firstElementChild, target);
}

/** true when the nodes hold real content (not just whitespace or empty wrappers) */
const hasContent = (nodes) => nodes.some((n) => (n.nodeType === Node.ELEMENT_NODE
  ? n.textContent.trim() !== '' || n.matches('picture, img') || !!n.querySelector('picture, img')
  : n.textContent.trim() !== ''));

function buildItem(mediaNodes, textNodes) {
  const li = document.createElement('li');
  li.className = 'tabs-tools-item';
  if (hasContent(mediaNodes)) {
    const media = document.createElement('div');
    media.className = 'tabs-tools-item-image';
    media.append(...mediaNodes);
    li.append(media);
  }
  if (hasContent(textNodes)) {
    const text = document.createElement('div');
    text.className = 'tabs-tools-item-text';
    text.append(...textNodes);
    li.append(text);
  }
  const link = li.querySelector('a[href]');
  if (link) {
    link.classList.add('tabs-tools-item-link');
    link.classList.remove('button');
    link.closest('.button-container')?.classList.remove('button-container');
  }
  return li;
}

/**
 * Splits a rich-text panel cell into tiles: every element holding a picture
 * starts a new tile; following text elements become its caption.
 * Elements before the first picture are kept as panel intro.
 */
function splitTiles(cell) {
  const intro = [];
  const tiles = [];
  [...cell.children].forEach((el) => {
    if (el.querySelector('picture') || el.tagName === 'PICTURE') {
      tiles.push({ media: [el], text: [] });
    } else if (tiles.length) {
      tiles[tiles.length - 1].text.push(el);
    } else {
      el.classList.add('tabs-tools-intro');
      intro.push(el);
    }
  });
  return { intro, items: tiles.map((t) => buildItem(t.media, t.text)) };
}

/**
 * Tool tabs (filters such as All / Health / Motor). Each row is one tile:
 * tab label | icon | linked label.
 * Rows sharing a tab label (or leaving it empty) form one panel, rendered as a slider.
 * A row with only tab label | rich text is split into tiles by pictures.
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  blockCount += 1;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-tools-list';
  tablist.setAttribute('role', 'tablist');

  const panels = [];
  const byLabel = new Map();
  let lastLabel = null;

  const panelFor = (labelText, labelCell) => {
    if (byLabel.has(labelText)) return byLabel.get(labelText);
    const index = panels.length;
    const id = `tabs-tools-${blockCount}-panel-${index + 1}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-tools-tab';
    button.id = `${id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', id);
    button.textContent = labelText;
    // the first row of a group carries the label; later rows may leave it empty
    if (labelCell?.textContent.trim() === labelText) moveCellInstrumentation(labelCell, button);
    button.addEventListener('click', () => selectTab(tablist, panels, index));
    tablist.append(button);

    const panel = document.createElement('div');
    panel.className = 'tabs-tools-panel';
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    const items = document.createElement('ul');
    items.className = 'tabs-tools-items';
    panel.append(items);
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
    const items = panel.querySelector('.tabs-tools-items');

    if (cells.length >= 3) {
      const [, media, text] = cells;
      const item = buildItem([...media.childNodes], [...text.childNodes]);
      moveInstrumentation(row, item);
      const mediaEl = item.querySelector('.tabs-tools-item-image');
      const textEl = item.querySelector('.tabs-tools-item-text');
      if (mediaEl) moveInstrumentation(media, mediaEl);
      if (textEl) moveInstrumentation(text, textEl);
      if (item.children.length) items.append(item);
    } else {
      const { intro, items: tiles } = splitTiles(cells[1]);
      items.before(...intro);
      items.append(...tiles);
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

  block.replaceChildren(tablist, ...panels);

  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '200' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  const prev = block.parentElement?.previousElementSibling;
  panels.forEach((panel, i) => {
    const label = tablist.children[i].textContent;
    const track = panel.querySelector('.tabs-tools-items');
    const { slideTo } = createSlideAnimation(track);
    initSlider(panel, track, {
      label, dots: true, paginationOnly: true, slideTo,
    });
  });
  if (panels.length) selectTab(tablist, panels, 0);

  // a heading (with optional intro copy) before the block shares its row when <= 3 tabs
  if (panels.length > 0 && panels.length <= 3
    && prev?.classList.contains('default-content-wrapper')
    && prev.querySelector('h1, h2, h3, h4, h5, h6')) {
    block.classList.add('tabs-tools-titled');
  }
}
