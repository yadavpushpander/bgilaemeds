/*
 * Login session, matching the live site:
 * - a visitor is logged in when the sign-in page has stored `userId` in sessionStorage
 *   (`userDetails` holds the profile);
 * - before leaving for sign-in, the current page is stored in `redirectAfterLogin`,
 *   the key the sign-in page reads to bring the visitor back.
 *
 * Preview only (localhost and *.aem.page): `?test-login=on` simulates a logged-in visitor,
 * `?test-login=off` logs out, and sign-in actions log in as the test user instead of leaving
 * for the live sign-in page. None of this runs on the live site.
 */

export const signInUrl = 'https://www.bajajgeneralinsurance.com/customer-signin.html';
const redirectKey = 'redirectAfterLogin';
const testParam = 'test-login';
const testUser = 'test-user';

export const isPreviewHost = /^(localhost|127\.0\.0\.1)$|\.aem\.page$/.test(window.location.hostname);

function readSession(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable (private mode); the visitor stays logged out.
  }
}

export function getUserId() {
  return readSession('userId')?.trim() || '';
}

export function isLoggedIn() {
  return Boolean(getUserId());
}

function setTestLogin(on) {
  writeSession('userId', on ? testUser : null);
  writeSession('userDetails', on ? JSON.stringify({ userDetails: { userSegment: 'test' } }) : null);
}

function applyTestLogin() {
  const url = new URL(window.location.href);
  const value = url.searchParams.get(testParam);
  if (value === null) return;
  if (isPreviewHost) setTestLogin(value !== 'off');
  url.searchParams.delete(testParam);
  window.history.replaceState(window.history.state, '', url);
}

applyTestLogin();

/** Leaves for sign-in; the visitor comes back to the current page afterwards. */
export function goToSignIn() {
  writeSession(redirectKey, window.location.href);
  if (isPreviewHost) {
    const url = new URL(window.location.href);
    url.searchParams.set(testParam, 'on');
    window.location.assign(url);
    return;
  }
  window.location.assign(signInUrl);
}

function isSignInLink(link) {
  try {
    return /\/customer-signin(\.html)?$/i.test(new URL(link.href).pathname);
  } catch {
    return false;
  }
}

// Any authored sign-in link (header icon, notifications, menu) returns the visitor here.
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href]');
  if (!link || !isSignInLink(link)) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    // opening in a new tab: keep the browser's behaviour
    writeSession(redirectKey, window.location.href);
    return;
  }
  event.preventDefault();
  goToSignIn();
});
