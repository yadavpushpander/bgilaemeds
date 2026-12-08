const storageKey = 'bgen-wishlist';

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

export function openWishlist() {
  document.dispatchEvent(new Event('wishlistopen'));
}
