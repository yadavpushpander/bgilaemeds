import { createOptimizedPicture } from '../../scripts/aem.js';
import { isLoggedIn, signInUrl } from '../../scripts/session.js';
import {
  confirmRemoval, getWishlist, productUrl, removeFromWishlist,
} from '../../scripts/wishlist.js';

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function link(text, href, className) {
  const a = el('a', className, text);
  a.href = href;
  return a;
}

/* live wording, used when the author leaves a field empty */
function defaultLoggedOut() {
  return [
    el('h2', '', 'Please login'),
    el('p', '', 'After login Browse our plans and add your selections to get started.'),
    el('p', '', link('Login', signInUrl, 'button primary')),
  ];
}

function defaultEmpty() {
  return [
    el('h2', '', 'Your Wishlist is Empty'),
    el('p', '', 'Browse our plans and add your selections to get started.'),
    el('p', '', link('Explore More', '/', 'button primary')),
  ];
}

function cellContent(row) {
  const cell = row?.querySelector(':scope > div');
  return cell?.textContent.trim() ? [...cell.childNodes] : null;
}

function itemCard(item, buyLabel) {
  const icon = el('div', 'wishlist-item-icon');
  if (item.image) {
    const img = el('img');
    img.src = item.image;
    img.alt = '';
    img.width = 48;
    img.height = 48;
    img.loading = 'lazy';
    icon.append(img);
  }
  const details = el('div', 'wishlist-item-details', el('h2', 'wishlist-item-name', item.name));
  if (item.features?.length) {
    details.append(el('ul', 'wishlist-item-features', ...item.features.map((f) => el('li', '', f))));
  }
  const remove = el('button', 'wishlist-item-remove');
  remove.type = 'button';
  remove.setAttribute('aria-label', `Remove ${item.name} from wishlist`);
  remove.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`;
  remove.addEventListener('click', async () => {
    if (!await confirmRemoval()) return;
    remove.disabled = true;
    try {
      await removeFromWishlist(item);
    } catch {
      remove.disabled = false;
    }
  });
  const buy = link(buyLabel, productUrl(item.url), 'button primary wishlist-item-buy');
  return el('li', 'wishlist-item', el('div', 'wishlist-item-head', icon, details, remove), buy);
}

/**
 * Wishlist page (live: /wishlist.html).
 * Rows (all optional): 1. icon for the login / empty message, 2. logged-out message,
 * 3. empty-wishlist message, 4. buy button label.
 * @param {Element} block the block element
 */
export default async function decorate(block) {
  const [imageRow, loggedOutRow, emptyRow, buyRow] = [...block.children];
  const picture = imageRow?.querySelector('picture');
  const img = picture?.querySelector('img');
  const icon = img ? createOptimizedPicture(img.src, img.alt, false, [{ width: '150' }]) : null;
  const loggedOut = cellContent(loggedOutRow) || defaultLoggedOut();
  const empty = cellContent(emptyRow) || defaultEmpty();
  const buyLabel = buyRow?.textContent.trim() || 'Buy Now';

  const message = el('div', 'wishlist-message');
  const count = el('span', 'wishlist-count');
  const list = el('ul', 'wishlist-items');
  const status = el('p', 'wishlist-status');
  status.setAttribute('role', 'status');
  const saved = el('div', 'wishlist-saved', el('h2', 'wishlist-title', 'Your Wishlist', count), list);
  block.replaceChildren(message, saved, status);

  function showMessage(content) {
    const nodes = content.map((n) => n.cloneNode(true));
    message.replaceChildren(...(icon ? [icon.cloneNode(true)] : []), ...nodes);
    message.hidden = false;
    saved.hidden = true;
  }

  async function render() {
    if (!isLoggedIn()) {
      showMessage(loggedOut);
      return;
    }
    status.textContent = 'Your wishlist is loading…';
    let items;
    try {
      items = await getWishlist();
    } catch {
      status.textContent = 'We could not load your wishlist. Please try again.';
      return;
    }
    status.textContent = '';
    if (!items.length) {
      showMessage(empty);
      return;
    }
    count.textContent = items.length;
    count.setAttribute('aria-label', `${items.length} plans`);
    list.replaceChildren(...items.map((item) => itemCard(item, buyLabel)));
    message.hidden = true;
    saved.hidden = false;
  }

  document.addEventListener('wishlistchange', render);
  window.addEventListener('pageshow', (event) => { if (event.persisted) render(); });
  await render();
}
