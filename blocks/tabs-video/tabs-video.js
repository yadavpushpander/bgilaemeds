import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider from '../../scripts/slider.js';
import { loadConsent, openCookiePreferences } from '../../scripts/martech.js';

let blockCount = 0;
let pendingPreferences;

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

function getPlayerSource(href) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(url.protocol)) return null;
  if (/\.(mp4|webm)$/i.test(url.pathname)) return { url: url.href, tag: 'video' };

  const [, route, pathId] = url.pathname.split('/');
  const host = url.hostname.replace(/^(www|m)\./, '');
  let id;
  if (host === 'youtu.be') id = route;
  if (['youtube.com', 'youtube-nocookie.com'].includes(host)) {
    if (route === 'watch') id = url.searchParams.get('v');
    if (['embed', 'shorts', 'live'].includes(route)) id = pathId;
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;

  const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
  const start = url.searchParams.get('start') || url.searchParams.get('t');
  if (/^\d+s?$/.test(start)) embed.searchParams.set('start', parseInt(start, 10));
  return { url: embed.href, tag: 'iframe' };
}

function hasFunctionalConsent() {
  // The shim can default to allowing categories before a visitor makes a choice.
  if (window.GOTRUST_SHIM?.getState?.()?.functional === false) return false;
  try {
    const saved = JSON.parse(localStorage.getItem('gotrust_consent_v1'));
    if (typeof saved?.functional === 'boolean') return saved.functional;
    const cookie = document.cookie.match(/(?:^|;\s*)gotrust_pb_ydt=([^;]+)/)?.[1];
    const choices = cookie ? JSON.parse(decodeURIComponent(cookie))?.category_choices : null;
    return choices?.functional === true;
  } catch {
    return false;
  }
}

function buildConsentPrompt(dialog, loadPlayer, link, copy) {
  const prompt = document.createElement('div');
  prompt.className = 'tabs-video-consent';
  prompt.innerHTML = `
    <span class="tabs-video-consent-icon" aria-hidden="true">▶</span>
    <p><strong></strong></p>
    <p class="tabs-video-consent-message"></p>
    <div class="tabs-video-consent-actions">
      <button type="button"></button>
      <button type="button"></button>
    </div>
    <p role="status"></p>`;

  const [accept, settings] = prompt.querySelectorAll('button');
  prompt.querySelector('strong').textContent = copy.get('consent-heading')
    || 'We need your consent to load YouTube content';
  prompt.querySelector('.tabs-video-consent-message').textContent = copy.get('consent-message')
    || 'This content is provided by YouTube and may collect data about your activity. '
      + 'Accept functional cookies to view it.';
  accept.textContent = copy.get('consent-accept-label') || 'Accept and load';
  settings.textContent = copy.get('consent-settings-label') || 'Cookie settings';
  const status = prompt.querySelector('[role="status"]');
  accept.addEventListener('click', async () => {
    accept.disabled = true;
    status.textContent = '';
    try {
      await loadConsent();
      if (!dialog.open) return;
      await window.grantGoTrustCookieCategory?.('functional');
      if (!dialog.open) return;
      if (hasFunctionalConsent()) {
        prompt.remove();
        loadPlayer();
        return;
      }
      status.textContent = 'Could not save consent. You can try again or open Cookie settings.';
    } catch {
      status.textContent = 'Could not save consent. Please try again.';
    } finally {
      accept.disabled = false;
    }
  });
  settings.addEventListener('click', async () => {
    await loadConsent();
    if (!dialog.open) return;
    if (!window.showGoTrustCookiePreferences && !window.OneTrust?.ToggleInfoDisplay) {
      status.textContent = 'Cookie settings are unavailable. Please try again.';
      return;
    }
    dialog.addEventListener('close', () => {
      pendingPreferences = new AbortController();
      window.addEventListener('GoTrustConsentReady', () => {
        if (link.isConnected && hasFunctionalConsent()) link.click();
      }, { once: true, signal: pendingPreferences.signal });
      openCookiePreferences();
    }, { once: true });
    dialog.close();
  });
  return prompt;
}

function bindVideo(link, copy) {
  const source = getPlayerSource(link.href);
  if (!source || typeof HTMLDialogElement === 'undefined') return;
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', (event) => {
    const modified = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (event.defaultPrevented || modified) {
      return;
    }
    pendingPreferences?.abort();
    event.preventDefault();
    const dialog = document.createElement('dialog');
    const close = document.createElement('button');
    const title = link.textContent.trim() || 'Video';
    dialog.className = 'tabs-video-dialog';
    dialog.setAttribute('aria-label', title);
    const loadPlayer = () => {
      const player = document.createElement(source.tag);
      player.title = title;
      if (source.tag === 'iframe') {
        player.allow = 'encrypted-media; picture-in-picture; fullscreen';
        player.allowFullscreen = true;
        player.referrerPolicy = 'strict-origin-when-cross-origin';
      } else {
        player.controls = true;
        player.playsInline = true;
        player.preload = 'metadata';
      }
      player.src = source.url;
      dialog.append(player);
      close.focus();
    };
    close.type = 'button';
    close.className = 'tabs-video-dialog-close';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close video');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', ({ target }) => {
      if (target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      link.focus();
    });
    dialog.append(close);
    if (source.tag === 'iframe' && !hasFunctionalConsent()) {
      dialog.append(buildConsentPrompt(dialog, loadPlayer, link, copy));
    } else {
      loadPlayer();
    }
    link.closest('.tabs-video').append(dialog);
    dialog.showModal();
    close.focus();
  });
}

function buildItem(mediaNodes, textNodes) {
  const li = document.createElement('li');
  li.className = 'tabs-video-item';
  if (hasContent(mediaNodes)) {
    const media = document.createElement('div');
    media.className = 'tabs-video-item-image';
    media.append(...mediaNodes);
    li.append(media);
  }
  if (hasContent(textNodes)) {
    const text = document.createElement('div');
    text.className = 'tabs-video-item-text';
    text.append(...textNodes);
    li.append(text);
  }
  const link = li.querySelector('a[href]');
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

/**
 * Video tabs. Each row is one video tile: tab label | poster image | caption (with link).
 * Rows sharing a tab label (or leaving it empty) form one panel, rendered as a slider.
 * A row with only tab label | rich text is split into tiles by pictures.
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  blockCount += 1;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-video-list';
  tablist.setAttribute('role', 'tablist');

  const panels = [];
  const byLabel = new Map();
  const consentCopy = new Map();
  let lastLabel = null;

  const panelFor = (labelText, labelCell) => {
    if (byLabel.has(labelText)) return byLabel.get(labelText);
    const index = panels.length;
    const id = `tabs-video-${blockCount}-panel-${index + 1}`;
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
    const cells = [...row.children];
    const key = cells[0]?.textContent.trim();
    if (cells.length === 2 && key === 'key-value') {
      row.remove();
      return;
    }
    if (cells.length === 2 && key.startsWith('consent-')) {
      consentCopy.set(key, cells[1].textContent.trim());
      row.remove();
      return;
    }
    const labelText = cells[0]?.textContent.trim() || lastLabel;
    if (!labelText || cells.length < 2) {
      row.remove();
      return;
    }
    lastLabel = labelText;
    const panel = panelFor(labelText, cells[0]);
    const items = panel.querySelector('.tabs-video-items');

    if (cells.length >= 3) {
      const [, media, text] = cells;
      const item = buildItem([...media.childNodes], [...text.childNodes]);
      moveInstrumentation(row, item);
      const mediaEl = item.querySelector('.tabs-video-item-image');
      const textEl = item.querySelector('.tabs-video-item-text');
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
  block.querySelectorAll('.tabs-video-item-link').forEach((link) => bindVideo(link, consentCopy));

  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '500' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  panels.forEach((panel, i) => {
    const label = tablist.children[i].textContent;
    initSlider(panel, panel.querySelector('.tabs-video-items'), { label });
  });
  if (panels.length) selectTab(tablist, panels, 0);
}
