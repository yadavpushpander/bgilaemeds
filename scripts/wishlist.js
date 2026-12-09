const storageKey = 'bgen-wishlist';
const pendingKey = `${storageKey}:pending`;
export const customerSignIn = 'https://www.bajajgeneralinsurance.com/customer-signin.html';

if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  try {
    sessionStorage.removeItem(pendingKey);
  } catch {
    // Storage may be unavailable.
  }
}

export function getUserId() {
  try {
    return sessionStorage.getItem('userId')?.trim() || '';
  } catch {
    return '';
  }
}

export function productUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, window.location.href);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function getWishlist() {
  const user = getUserId();
  if (!user) return [];
  try {
    const items = JSON.parse(localStorage.getItem(`${storageKey}:${user}`));
    return Array.isArray(items) ? items.filter((item) => (
      item && typeof item.name === 'string' && productUrl(item.url)
    )) : [];
  } catch {
    return [];
  }
}

export function toggleWishlist(item) {
  const user = getUserId();
  if (!user) return false;

  const items = getWishlist();
  const saved = items.some(({ url }) => url === item.url);
  const next = saved ? items.filter(({ url }) => url !== item.url) : [...items, item];
  localStorage.setItem(`${storageKey}:${user}`, JSON.stringify(next));
  document.dispatchEvent(new Event('wishlistchange'));
  return true;
}

function getPendingUrls() {
  try {
    const stored = sessionStorage.getItem(pendingKey);
    if (!stored) return [];
    // Earlier versions stored a single URL as plain text.
    if (/^https?:\/\//i.test(stored)) return [stored];
    const urls = JSON.parse(stored);
    return Array.isArray(urls) ? urls : [];
  } catch {
    return [];
  }
}

export function isWishlistPending(url) {
  return getPendingUrls().includes(url);
}

export function redirectToWishlistLogin(url) {
  const urls = JSON.stringify([...new Set([...getPendingUrls(), url])]);
  try {
    sessionStorage.setItem(pendingKey, urls);
  } catch {
    // Sign-in still works when storage is unavailable.
  }
  window.location.assign(customerSignIn);
}
