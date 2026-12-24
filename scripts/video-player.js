import { loadConsent, openCookiePreferences } from './martech.js';

let pendingPreferences;

export function getPlayerSource(href, { enableSharing = false } = {}) {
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

  // The privacy-enhanced player offers Copy link instead of YouTube's Share menu.
  const embedHost = enableSharing && host !== 'youtube-nocookie.com'
    ? 'www.youtube.com' : 'www.youtube-nocookie.com';
  const embed = new URL(`https://${embedHost}/embed/${id}`);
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
  prompt.className = 'video-player-consent';
  prompt.innerHTML = `
    <span class="video-player-consent-icon" aria-hidden="true">▶</span>
    <p><strong></strong></p>
    <p class="video-player-consent-message"></p>
    <div class="video-player-consent-actions">
      <button type="button"></button>
      <button type="button"></button>
    </div>
    <p role="status"></p>`;

  const [accept, settings] = prompt.querySelectorAll('button');
  prompt.querySelector('strong').textContent = copy.get('consent-heading')
    || 'We need your consent to load YouTube content';
  prompt.querySelector('.video-player-consent-message').textContent = copy.get('consent-message')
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

export function bindVideo(link, block, copy, options = { enableSharing: true }) {
  const source = getPlayerSource(link.href, options);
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
    const title = link.textContent.trim() || link.getAttribute('aria-label') || 'Video';
    dialog.className = 'video-player-dialog';
    dialog.setAttribute('aria-label', title);
    const loadPlayer = () => {
      const player = document.createElement(source.tag);
      player.title = title;
      if (source.tag === 'iframe') {
        player.allow = 'encrypted-media; picture-in-picture; fullscreen; web-share; clipboard-write';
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
    close.className = 'video-player-dialog-close';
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
    block.append(dialog);
    dialog.showModal();
    close.focus();
  });
}

export function readVideoConsentCopy(block) {
  const copy = new Map();
  [...block.children].forEach((row) => {
    const [keyCell, valueCell] = row.children;
    if (row.children.length !== 2 || valueCell.querySelector('picture, img, a, ul, ol')) return;
    const key = keyCell.textContent.trim();
    if (key === 'key-value' || /^consent-(heading|message|accept-label|settings-label)$/.test(key)) {
      copy.set(key, valueCell.textContent.trim());
      row.remove();
    }
  });
  return copy;
}
