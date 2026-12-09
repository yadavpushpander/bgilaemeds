/*
 * Wishlist for logged-in visitors (login state lives in session.js).
 *
 * Items are { name, url, image?, features? }. They are kept per user in the browser for now.
 * To use Bajaj's wishlist service instead (retrieveWishlist / addToWishlist /
 * deleteFromWishlist), replace the three `store` functions below; everything else, including
 * the "wishlistchange" event the header, plan cards and wishlist page listen to, stays the same.
 *
 * Logged-out visitors who pick a plan are sent to sign in; the plan is remembered for the tab
 * and added as soon as they come back logged in (the live site does the same).
 */
import { getUserId, goToSignIn } from './session.js';

const storageKey = 'bgen-wishlist';
const pendingKey = `${storageKey}:pending`;

export function productUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, window.location.href);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function cleanItem(item) {
  const url = productUrl(item?.url);
  const name = typeof item?.name === 'string' ? item.name.trim() : '';
  if (!url || !name) return null;
  const clean = { name, url };
  const image = productUrl(item.image);
  if (image) clean.image = image;
  if (Array.isArray(item.features)) {
    clean.features = item.features.filter((f) => typeof f === 'string' && f.trim()).slice(0, 6);
  }
  return clean;
}

function readList(key, storage = localStorage) {
  try {
    const items = JSON.parse(storage.getItem(key));
    return Array.isArray(items) ? items.map(cleanItem).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/* ---------- store: swap these for the wishlist service ---------- */
const store = {
  async list(user) {
    return readList(`${storageKey}:${user}`);
  },
  async add(user, item) {
    const items = await store.list(user);
    if (items.some(({ url }) => url === item.url)) return;
    localStorage.setItem(`${storageKey}:${user}`, JSON.stringify([...items, item]));
  },
  async remove(user, item) {
    const items = await store.list(user);
    localStorage.setItem(`${storageKey}:${user}`, JSON.stringify(items.filter(({ url }) => url !== item.url)));
  },
};

function notify() {
  document.dispatchEvent(new Event('wishlistchange'));
}

export async function getWishlist() {
  const user = getUserId();
  return user ? store.list(user) : [];
}

export async function isInWishlist(url) {
  return (await getWishlist()).some((item) => item.url === url);
}

export async function addToWishlist(item) {
  const user = getUserId();
  const clean = cleanItem(item);
  if (!user || !clean) return false;
  await store.add(user, clean);
  notify();
  return true;
}

export async function removeFromWishlist(item) {
  const user = getUserId();
  if (!user) return false;
  await store.remove(user, item);
  notify();
  return true;
}

/* ---------- logged-out visitors: remember, sign in, add on return ---------- */
function writePending(items) {
  try {
    if (items.length) sessionStorage.setItem(pendingKey, JSON.stringify(items));
    else sessionStorage.removeItem(pendingKey);
  } catch {
    // Sign-in still works without storage; the plan just isn't added afterwards.
  }
}

export function addAfterSignIn(item) {
  const clean = cleanItem(item);
  if (clean) {
    const pending = readList(pendingKey, sessionStorage).filter(({ url }) => url !== clean.url);
    writePending([...pending, clean]);
  }
  goToSignIn();
}

async function addPending() {
  if (!getUserId()) return;
  const pending = readList(pendingKey, sessionStorage);
  if (!pending.length) return;
  writePending([]);
  // one at a time: each add reads and rewrites the stored list
  await pending.reduce((previous, item) => previous
    .then(() => addToWishlist(item))
    .catch(() => {
      // An item that could not be saved can be added again from the plan cards.
    }), Promise.resolve());
}

addPending();

/* ---------- remove confirmation (live: "You want to delete from Wishlist ?") ---------- */
let dialog;

function buildDialog() {
  dialog = document.createElement('dialog');
  dialog.className = 'wishlist-confirm';
  dialog.setAttribute('aria-labelledby', 'wishlist-confirm-title');
  dialog.innerHTML = `
    <form method="dialog">
      <button class="wishlist-confirm-close" value="cancel" aria-label="Close"></button>
      <p class="wishlist-confirm-title" id="wishlist-confirm-title">You want to delete from Wishlist ?</p>
      <p class="wishlist-confirm-text">This action will permanently delete the item from your Wishlist. You can add it back later.</p>
      <div class="wishlist-confirm-actions">
        <button class="button secondary" value="cancel">Cancel</button>
        <button class="button primary" value="delete">Delete</button>
      </div>
    </form>`;
  document.body.append(dialog);
}

/** Resolves true when the visitor confirms removing the plan. */
export function confirmRemoval() {
  if (!dialog) buildDialog();
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'delete'), { once: true });
    dialog.showModal();
  });
}
