import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { createSlideAnimation } from '../../scripts/slider-autoplay.js';
import initSlider from '../../scripts/slider.js';
import { bindVideo, getPlayerSource, readVideoConsentCopy } from '../../scripts/video-player.js';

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

function buildItem(mediaNodes, textNodes, videoCell) {
  const li = document.createElement('li');
  li.className = 'tabs-video-item';
  if (hasContent(mediaNodes)) {
    const media = document.createElement('div');
    media.className = 'tabs-video-item-image';
    media.append(...mediaNodes);
    li.append(media);
  }
  const videoUrl = videoCell?.querySelector('a[href]')?.href || videoCell?.textContent.trim();
  const videoLink = videoUrl && document.createElement('a');
  if (videoLink) videoLink.href = videoUrl;
  const playableLink = videoLink && getPlayerSource(videoLink.href) ? videoLink : null;
  if (hasContent(textNodes) || playableLink) {
    const text = document.createElement('div');
    text.className = 'tabs-video-item-text';
    text.append(...textNodes);
    if (playableLink) {
      playableLink.textContent = 'Watch video';
      moveCellInstrumentation(videoCell, playableLink);
      const action = document.createElement('p');
      action.append(playableLink);
      text.append(action);
    }
    li.append(text);
  }
  const link = playableLink || li.querySelector('a[href]');
  if (link) {
    link.classList.add('tabs-video-item-link');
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
      el.classList.add('tabs-video-intro');
      intro.push(el);
    }
  });
  return { intro, items: tiles.map((t) => buildItem(t.media, t.text)) };
}

/** language groups, in toggle order; items without a language are English */
const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'hi', label: 'अ', name: 'हिंदी' },
];

const LANGUAGE_VALUE = /^(en|english|hi|hindi)$/i;

/**
 * The language cell is the row's last cell (never the label cell) when it holds en / hi;
 * empty cells before it may be left out of the markup, so its position varies.
 * @returns {{ lang: string, langCell: Element|null }}
 */
function readLanguage(cells) {
  const last = cells.length >= 2 ? cells[cells.length - 1] : null;
  const value = last?.textContent.trim() || '';
  if (!last || !LANGUAGE_VALUE.test(value)) return { lang: 'en', langCell: null };
  return { lang: /^hi/i.test(value) ? 'hi' : 'en', langCell: last };
}

/**
 * EN / अ switch, placed next to the section's View All link (as on the live site),
 * or above the tabs when the section has no such link.
 */
function buildLanguageToggle(block, wrappers) {
  const toggle = document.createElement('div');
  toggle.className = 'tabs-video-lang-toggle';
  toggle.setAttribute('role', 'group');
  toggle.setAttribute('aria-label', 'Video language');
  toggle.dataset.active = LANGUAGES[0].code;
  LANGUAGES.filter(({ code }) => wrappers.has(code)).forEach(({ code, label, name }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-video-lang-option';
    button.textContent = label;
    button.lang = code;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', code === toggle.dataset.active);
    button.addEventListener('click', () => {
      toggle.dataset.active = code;
      toggle.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === button));
      wrappers.forEach((wrapper, lang) => { wrapper.hidden = lang !== code; });
    });
    toggle.append(button);
  });

  const header = block.closest('.section')?.querySelector('.default-content-wrapper');
  const viewAll = header?.querySelector('a.cta-link, a.button')?.closest('p');
  if (viewAll) {
    const actions = document.createElement('div');
    actions.className = 'tabs-video-actions';
    viewAll.before(actions);
    actions.append(toggle, viewAll);
  } else {
    block.prepend(toggle);
  }
}

/**
 * Video tabs. Each row is one video tile:
 * tab label | poster image | caption | optional video URL | optional language (en / hi).
 * Rows sharing a tab label (or leaving it empty) form one panel, rendered as a slider.
 * A row with only tab label | rich text is split into tiles by pictures.
 * Hindi items are authored separately; when there are any, an EN / अ toggle switches
 * between the English and the Hindi set of tabs.
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  blockCount += 1;
  const consentCopy = readVideoConsentCopy(block);
  const groups = new Map();

  const groupFor = (lang) => {
    if (!groups.has(lang)) {
      const tablist = document.createElement('div');
      tablist.className = 'tabs-video-list';
      tablist.setAttribute('role', 'tablist');
      groups.set(lang, {
        tablist, panels: [], byLabel: new Map(), lastLabel: null,
      });
    }
    return groups.get(lang);
  };

  const panelFor = (group, lang, labelText, labelCell) => {
    const { tablist, panels, byLabel } = group;
    if (byLabel.has(labelText)) return byLabel.get(labelText);
    const index = panels.length;
    const id = `tabs-video-${blockCount}-${lang}-panel-${index + 1}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-video-tab';
    button.id = `${id}-tab`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', id);
    button.textContent = labelText;
    // the first row of a group carries the label; later rows may leave it empty
    if (labelCell?.textContent.trim() === labelText) moveCellInstrumentation(labelCell, button);
    button.addEventListener('click', () => selectTab(tablist, panels, index));
    tablist.append(button);

    const panel = document.createElement('div');
    panel.className = 'tabs-video-panel';
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    const items = document.createElement('ul');
    items.className = 'tabs-video-items';
    panel.append(items);
    panels.push(panel);
    byLabel.set(labelText, panel);
    return panel;
  };

  [...block.children].forEach((row) => {
    const allCells = [...row.children];
    const authoredItem = row.hasAttribute('data-aue-resource');
    const { lang, langCell } = readLanguage(allCells);
    const cells = allCells.filter((cell) => cell !== langCell);
    const group = groupFor(lang);
    const labelText = cells[0]?.textContent.trim() || group.lastLabel || (authoredItem ? 'Video' : '');
    if (!labelText || (cells.length < 2 && !authoredItem)) {
      row.remove();
      return;
    }
    group.lastLabel = labelText;
    const panel = panelFor(group, lang, labelText, cells[0]);
    const items = panel.querySelector('.tabs-video-items');

    if (cells.length >= 3 || authoredItem) {
      const [, media, text, video] = cells;
      const item = buildItem(
        Array.from(media?.childNodes || []),
        Array.from(text?.childNodes || []),
        video,
      );
      moveInstrumentation(row, item);
      const mediaEl = item.querySelector('.tabs-video-item-image');
      const textEl = item.querySelector('.tabs-video-item-text');
      if (mediaEl) moveInstrumentation(media, mediaEl);
      if (text && textEl) moveInstrumentation(text, textEl);
      if (authoredItem && !item.children.length) {
        const placeholder = document.createElement('p');
        placeholder.textContent = 'Select this item to add a poster, caption, or video URL.';
        item.append(placeholder);
      }
      if (item.children.length) items.append(item);
    } else {
      const { intro, items: tiles } = splitTiles(cells[1]);
      items.before(...intro);
      items.append(...tiles);
    }
    row.remove();
  });

  // drop groups that ended up without panels (e.g. only removed rows)
  [...groups.keys()].forEach((lang) => {
    if (!groups.get(lang).panels.length) groups.delete(lang);
  });

  groups.forEach(({ tablist, panels }) => {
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
  });

  if (groups.size > 1) {
    // one wrapper per language; English first and visible
    const wrappers = new Map();
    LANGUAGES.filter(({ code }) => groups.has(code)).forEach(({ code }, i) => {
      const { tablist, panels } = groups.get(code);
      const wrapper = document.createElement('div');
      wrapper.className = 'tabs-video-lang';
      wrapper.dataset.lang = code;
      wrapper.lang = code;
      wrapper.hidden = i > 0;
      wrapper.append(tablist, ...panels);
      wrappers.set(code, wrapper);
    });
    block.replaceChildren(...wrappers.values());
    buildLanguageToggle(block, wrappers);
  } else if (groups.size === 1) {
    const [[lang, { tablist, panels }]] = [...groups];
    block.replaceChildren(tablist, ...panels);
    if (lang !== 'en') block.lang = lang;
  } else {
    block.replaceChildren();
    if (block.hasAttribute('data-aue-resource')) {
      const placeholder = document.createElement('p');
      placeholder.textContent = 'Add a Tabs Video Item to begin.';
      block.append(placeholder);
    }
  }
  block.querySelectorAll('.tabs-video-item-link').forEach((link) => bindVideo(link, block, consentCopy));

  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '500' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  groups.forEach(({ tablist, panels }) => {
    panels.forEach((panel, i) => {
      const label = tablist.children[i].textContent;
      const track = panel.querySelector('.tabs-video-items');
      const { slideTo } = createSlideAnimation(track);
      initSlider(panel, track, {
        label,
        dots: true,
        paginationOnly: true,
        singleStep: true,
        slideTo,
      });
    });
    selectTab(tablist, panels, 0);
  });
}
