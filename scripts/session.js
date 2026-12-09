/*
 * Login session, matching the live site (BGEN session spec):
 * - a visitor is logged in when the sign-in page (OTP validation) has stored `userId` in
 *   sessionStorage; every module uses isLoggedIn() for that check;
 * - session keys: userId, mobileNumber, userDetails, Uniquekey, encrypted;
 *   cookies: auth_token, mobileNumber, profileName, profileFullName;
 * - before leaving for sign-in, the return page is stored in `redirectAfterLogin`, the key the
 *   sign-in page reads to bring the visitor back;
 * - guests cannot open the dashboard (My Profile) or the cart: they are sent to sign in and
 *   land on that page afterwards. Wishlist pages and hearts handle guests themselves.
 *
 * Still to come from BGEN: session timeout, token expiry and logout rules. Logout here clears
 * the keys and cookies above; an HttpOnly auth_token can only be cleared by Bajaj's servers.
 *
 * Preview only (localhost and *.aem.page): `?test-login=on` simulates a logged-in visitor,
 * `?test-login=off` logs out, and sign-in actions log in as the test user instead of leaving
 * for the live sign-in page. None of this runs on the live site.
 */

export const signInUrl = 'https://www.bajajgeneralinsurance.com/customer-signin.html';
export const dashboardUrl = 'https://www.bajajgeneralinsurance.com/myprofile/';
const redirectKey = 'redirectAfterLogin';
const sessionKeys = ['userId', 'mobileNumber', 'userDetails', 'Uniquekey', 'encrypted'];
const cookieKeys = ['auth_token', 'mobileNumber', 'profileName', 'profileFullName'];
const protectedPaths = /^\/(cart|myprofile|dashboard)(\.html|\/)?$/i;
const testParam = 'test-login';
const testUser = 'test-user';

export const isPreviewHost = /^(localhost|127\.0\.0\.1)$|\.aem\.page$/.test(window.location.hostname);
export const isAuthorHost = /\.adobeaemcloud\.com$/.test(window.location.hostname);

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

export function getCookie(name) {
  const match = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  if (!match) return '';
  try {
    return decodeURIComponent(match.slice(name.length + 1));
  } catch {
    return match.slice(name.length + 1);
  }
}

function clearCookie(name) {
  const expired = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  document.cookie = expired;
  // live sets some cookies for the whole bajajgeneralinsurance.com domain
  const site = window.location.hostname.match(/(^|\.)(bajajgeneralinsurance\.com)$/)?.[2];
  if (site) document.cookie = `${expired}; domain=.${site}`;
}

export function getUserId() {
  return readSession('userId')?.trim() || '';
}

export function isLoggedIn() {
  return Boolean(getUserId());
}

/** The logged-in visitor's session values; empty strings / null for guests. */
export function getSession() {
  if (!isLoggedIn()) return null;
  let userDetails = null;
  try {
    userDetails = JSON.parse(readSession('userDetails'));
  } catch {
    // not JSON: leave empty
  }
  return {
    userId: getUserId(),
    mobileNumber: readSession('mobileNumber') || getCookie('mobileNumber'),
    userDetails,
    uniqueKey: readSession('Uniquekey') || '',
    encrypted: readSession('encrypted') || '',
    authToken: getCookie('auth_token'),
    // live shows profileFullName, falling back to profileName
    name: getCookie('profileFullName').trim() || getCookie('profileName').trim(),
  };
}

/** Ends the session: clears the session keys and login cookies, then refreshes the page. */
export function logout() {
  sessionKeys.forEach((key) => writeSession(key, null));
  cookieKeys.forEach(clearCookie);
  document.dispatchEvent(new Event('sessionchange'));
  const onProtectedPage = protectedPaths.test(window.location.pathname);
  window.location.assign(onProtectedPage ? '/' : window.location.href);
}

function setTestLogin() {
  writeSession('userId', testUser);
  writeSession('mobileNumber', '9000000000');
  writeSession('userDetails', JSON.stringify({ userDetails: { userSegment: 'test' } }));
  document.cookie = `profileFullName=${encodeURIComponent('Test User')}; path=/`;
}

function applyTestLogin() {
  const url = new URL(window.location.href);
  const value = url.searchParams.get(testParam);
  if (value === null) return;
  url.searchParams.delete(testParam);
  window.history.replaceState(window.history.state, '', url);
  if (!isPreviewHost) return;
  if (value === 'off') {
    sessionKeys.forEach((key) => writeSession(key, null));
    cookieKeys.forEach(clearCookie);
  } else {
    setTestLogin();
  }
}

applyTestLogin();

/** Leaves for sign-in; the visitor lands on `returnUrl` (default: this page) afterwards. */
export function goToSignIn(returnUrl = window.location.href) {
  writeSession(redirectKey, returnUrl);
  if (isPreviewHost) {
    const url = new URL(returnUrl, window.location.href);
    url.searchParams.set(testParam, 'on');
    window.location.assign(url);
    return;
  }
  window.location.assign(signInUrl);
}

function pathOf(link) {
  try {
    const url = new URL(link.href);
    const ours = url.origin === window.location.origin
      || /(^|\.)bajajgeneralinsurance\.com$/.test(url.hostname);
    return ours ? url.pathname : '';
  } catch {
    return '';
  }
}

export function isSignInLink(link) {
  return /^\/customer-signin(\.html)?$/i.test(pathOf(link));
}

export function isProtectedLink(link) {
  return protectedPaths.test(pathOf(link));
}

// Sign-in links return the visitor here; guests following a cart or dashboard link sign in first.
document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href]');
  if (!link) return;
  const signIn = isSignInLink(link);
  const guarded = !signIn && !isLoggedIn() && isProtectedLink(link);
  if (!signIn && !guarded) return;
  const returnUrl = guarded ? link.href : window.location.href;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    // opening in a new tab: keep the browser's behaviour
    writeSession(redirectKey, returnUrl);
    return;
  }
  event.preventDefault();
  goToSignIn(returnUrl);
});

// A guest opening a cart or dashboard page directly signs in first (not on the AEM author,
// where authors edit these pages without a visitor session).
if (!isAuthorHost && !isLoggedIn() && protectedPaths.test(window.location.pathname)) {
  goToSignIn();
}
