/*
 * First visit, for content shown only to new visitors (sticky quote bar, scroll popup).
 * On live these are Adobe Target offers for new visitors; here a visitor's first visit is
 * their first browser session on the site. The first page marks the browser as visited
 * (localStorage) and the tab session as the first visit (sessionStorage), so every page of
 * that session still counts as the first visit; later sessions do not.
 *
 * Preview only (localhost, *.aem.page): `?first-visit=reset` forgets the visit and the popup
 * so both can be tested again.
 */
import { isPreviewHost } from './session.js';

const visitedKey = 'bgen-visited';
const sessionKey = 'bgen-first-visit';
export const popupShownKey = 'bgen-scroll-popup-shown';

function resetIfAsked() {
  const url = new URL(window.location.href);
  if (url.searchParams.get('first-visit') !== 'reset') return;
  url.searchParams.delete('first-visit');
  window.history.replaceState(window.history.state, '', url);
  if (!isPreviewHost) return;
  [visitedKey, popupShownKey].forEach((key) => localStorage.removeItem(key));
  sessionStorage.removeItem(sessionKey);
}

let firstVisit = false;
try {
  resetIfAsked();
  if (sessionStorage.getItem(sessionKey)) {
    firstVisit = true;
  } else if (!localStorage.getItem(visitedKey)) {
    localStorage.setItem(visitedKey, String(Date.now()));
    sessionStorage.setItem(sessionKey, '1');
    firstVisit = true;
  }
} catch {
  // storage unavailable: treat as a returning visitor and show nothing
}

export function isFirstVisit() {
  return firstVisit;
}

/** Scrolled share of the page, 0–100 (0 when the page does not scroll). */
export function scrollPercent() {
  const doc = document.documentElement;
  const max = Math.max(doc.scrollHeight, document.body.scrollHeight) - window.innerHeight;
  return max > 0 ? ((window.scrollY || doc.scrollTop) / max) * 100 : 0;
}
