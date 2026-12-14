import { loadScript } from './aem.js';
import { getSession, getUserId, goToSignIn } from './session.js';

const pendingKey = 'bgen-wishlist:pending';
const apiUrl = 'https://webapi.bajajgeneral.com/BagicWCMCommon/BagicWCMCoreService/Api';
const basketRows = ['healthRow', 'motorRow', 'travelRow', 'petRow', 'homeRow', 'cyberRow'];
const liveHost = 'www.bajajgeneralinsurance.com';
let pendingRead;
let clientLoad;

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

function readPending() {
  try {
    const items = JSON.parse(sessionStorage.getItem(pendingKey));
    return Array.isArray(items) ? items.map(cleanItem).filter(Boolean) : [];
  } catch {
    return [];
  }
}

async function getEncryption(deleting) {
  if (!window.EAEService && window.location.hostname === liveHost) {
    // Reuse the live client's crypto and token setup on its own origin.
    clientLoad ||= (window.CryptoJS
      ? Promise.resolve()
      : loadScript('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js'))
      .then(() => loadScript('/etc.clientlibs/revampbagic/clientlibs/clientlib-api.lc-d6443375d609dd712267b8692f40788a-lc.js'))
      .catch((error) => {
        clientLoad = null;
        throw error;
      });
    await clientLoad;
  }
  const crypto = deleting ? window.CommonApiEncryptDecryptService : window.EAEService;
  if (!crypto) throw new Error('Bajaj wishlist encryption service is unavailable.');
  return crypto;
}

async function request(operation, correlationId, payload, deleting = false) {
  const crypto = await getEncryption(deleting);

  let token;
  if (deleting) {
    const response = await fetch('/bin/api/v2/getAccessToken.json', { credentials: 'same-origin' });
    if (!response.ok) throw new Error('Could not retrieve the Bajaj access token.');
    token = (await response.json()).accessToken;
  } else {
    token = sessionStorage.getItem('external_access_token')
      || await window.getExternalAccessToken?.();
  }
  if (!token) throw new Error('Bajaj wishlist access token is unavailable.');

  const response = await fetch(`${apiUrl}/${operation}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Auth: `Bearer ${token}`,
      BusinessCorelationId: correlationId,
    },
    body: JSON.stringify({ payload: crypto.encrypt(JSON.stringify(payload)) }),
  });
  if (!response.ok) throw new Error(`Wishlist request failed (${response.status}).`);
  const { Response } = await response.json();
  const result = JSON.parse(crypto.decrypt(Response));
  if (result.error_CODE != null && String(result.error_CODE) !== '200') {
    throw new Error('Bajaj rejected the wishlist request.');
  }
  return result;
}

function mobileNumber(session) {
  if (!session?.mobileNumber) throw new Error('Bajaj wishlist requires a signed-in mobile number.');
  return session.mobileNumber;
}

async function retrieve(session) {
  const result = await request('retrieveWishlist', 'DSSfrehre4566', {
    mobileNumber: mobileNumber(session),
  });
  return basketRows.flatMap((key) => (result.basket?.[key] ?? []).map((row) => {
    const item = cleanItem({
      name: row.productName,
      url: row.productUrl,
      image: row.icon,
      features: row.usp,
    });
    return item && {
      ...item,
      wishlistBasketNo: row.wishlistBasketNo,
      wishlistBasketRowNo: row.wishlistBasketRowNo,
      row: key,
    };
  })).filter(Boolean);
}

function matchesPlan(saved, plan) {
  return saved.url === plan.url || (saved.row === 'healthRow' && saved.name === plan.name);
}

function notify() {
  document.dispatchEvent(new Event('wishlistchange'));
}

export async function getWishlist() {
  const session = getSession();
  if (!session) return [];
  if (pendingRead?.userId === session.userId) return pendingRead.promise;
  const promise = retrieve(session).finally(() => {
    if (pendingRead?.promise === promise) pendingRead = null;
  });
  pendingRead = { userId: session.userId, promise };
  return promise;
}

export async function isInWishlist(plan) {
  return (await getWishlist()).some((item) => matchesPlan(item, plan));
}

export async function addToWishlist(item) {
  const session = getSession();
  const clean = cleanItem(item);
  if (!session || !clean) return false;
  const result = await request('addToWishlist', 'aqDHEH4455', {
    mobileNumber: mobileNumber(session),
    customerName: session.name,
    source: 'Websales',
    lob: 'health',
    healthRow: [{
      productName: clean.name,
      productUrl: clean.url,
      businessType: '',
      productCategory: '',
      lob: 'health',
      icon: clean.image,
      usp: clean.features ?? [],
    }],
  });
  if (String(result.error_CODE) !== '200' || result.error_MSG !== 'Success') {
    throw new Error('Bajaj could not add the plan to the wishlist.');
  }
  pendingRead = null;
  notify();
  return true;
}

export async function removeFromWishlist(item) {
  const session = getSession();
  if (!session) return false;
  const saved = item.wishlistBasketNo != null ? item
    : (await getWishlist()).find((plan) => matchesPlan(plan, item));
  if (saved?.wishlistBasketNo == null || saved.wishlistBasketRowNo == null) {
    throw new Error('The saved plan is missing its Bajaj basket identifiers.');
  }
  await request('deleteFromWishlist', 'CSDGHRGWY53756', {
    mobileNumber: mobileNumber(session),
    wishlistBasketNo: saved.wishlistBasketNo,
    wishlistBasketRowNo: saved.wishlistBasketRowNo,
  }, true);
  pendingRead = null;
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
    const pending = readPending().filter(({ url }) => url !== clean.url);
    writePending([...pending, clean]);
  }
  goToSignIn();
}

async function addPending() {
  if (!getUserId()) return;
  await readPending().reduce((previous, item) => previous.then(async () => {
    try {
      if (await isInWishlist(item) || await addToWishlist(item)) {
        writePending(readPending().filter(({ url }) => url !== item.url));
      }
    } catch {
      // Keep the plan pending if the live service is temporarily unavailable.
    }
  }), Promise.resolve());
}

addPending();

/* ---------- remove confirmation (live: "You want to delete from Wishlist ?") ---------- */
let dialog;

function buildDialog() {
  dialog = document.createElement('dialog');
  dialog.className = 'wishlist-confirm';
  dialog.setAttribute('aria-labelledby', 'wishlist-confirm-title');
  dialog.setAttribute('aria-describedby', 'wishlist-confirm-text');
  dialog.innerHTML = `
    <form method="dialog">
      <img class="wishlist-confirm-banner" src="/images/wishlist/remove-banner.webp" width="390" height="236" alt="">
      <button class="wishlist-confirm-close" value="cancel" aria-label="Close" autofocus></button>
      <div class="wishlist-confirm-content">
        <h2 class="wishlist-confirm-title" id="wishlist-confirm-title">You want to delete from Wishlist ?</h2>
        <p class="wishlist-confirm-text" id="wishlist-confirm-text">This action will permanently delete the item from your Wishlist. You can add it back later.</p>
        <button class="button primary wishlist-confirm-remove" value="delete">Remove</button>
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
