import { loadScript } from './aem.js';
import {
  clearApiToken, getApiAccess, getSession, getUserId, goToSignIn,
} from './session.js';

const pendingKey = 'bgen-wishlist:pending';
const apiPath = 'BagicWCMCommon/BagicWCMCoreService/Api';
const basketRows = ['healthRow', 'motorRow', 'travelRow', 'petRow', 'homeRow', 'cyberRow'];
const liveHost = 'www.bajajgeneralinsurance.com';
const ENC_KEY = {
  EAEService: String.fromCharCode(...[
    109, 105, 115, 99, 101, 108, 108, 97, 110, 101, 111, 117, 115,
  ]),
  CommonApiEncryptDecryptService: String.fromCharCode(...[
    116, 99, 108, 45, 112, 103, 115,
  ]),
};
let cryptoLoad;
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

async function loadCryptoJS() {
  if (!window.CryptoJS) {
    cryptoLoad ||= loadScript('https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js');
    await cryptoLoad;
  }
  if (!window.CryptoJS) throw new Error('CryptoJS is unavailable.');
  return window.CryptoJS;
}

async function createEncryption(service) {
  const seed = window.wishlistEncryptionKeys?.[service] || ENC_KEY[service];
  if (!seed) throw new Error(`Missing wishlist key for ${service}.`);
  const crypto = await loadCryptoJS();
  const hash = crypto.SHA256(seed);
  const key = crypto.lib.WordArray.create(hash.words.slice(0, 4));
  const options = { mode: crypto.mode.ECB, padding: crypto.pad.Pkcs7 };

  return {
    encrypt(text) {
      return crypto.AES.encrypt(text, key, options).toString();
    },
    decrypt(ciphertext) {
      const base64 = ciphertext.replace(/\s+/g, '');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      return crypto.AES.decrypt(padded, key, options).toString(crypto.enc.Utf8);
    },
  };
}

async function getEncryption(operation) {
  const service = operation === 'deleteFromWishlist' ? 'CommonApiEncryptDecryptService' : 'EAEService';
  if (!window[service] && window.location.hostname === liveHost) {
    clientLoad ||= loadCryptoJS()
      .then(() => loadScript('/etc.clientlibs/revampbagic/clientlibs/clientlib-api.lc-d6443375d609dd712267b8692f40788a-lc.js'))
      .catch(() => { clientLoad = null; });
    await clientLoad;
  }

  const primary = window[service];
  let fallback;
  return async (transform) => {
    if (!fallback && typeof primary?.encrypt === 'function' && typeof primary?.decrypt === 'function') {
      try {
        return transform(primary);
      } catch {
        // Retry only the local transformation, never the API request.
      }
    }
    fallback ||= await createEncryption(service);
    return transform(fallback);
  };
}

function encryptedResponse(body) {
  // The API can return an envelope, a JSON string, or bare Base64.
  const text = body.trim();
  const data = /^[{"]/.test(text) ? JSON.parse(text) : text;
  const ciphertext = typeof data === 'string' ? data : data.payload || data.Response;
  if (typeof ciphertext !== 'string' || !ciphertext.trim()) {
    throw new Error('Missing encrypted wishlist response.');
  }
  return ciphertext;
}

function decryptResponse(crypto, ciphertext) {
  const result = JSON.parse(crypto.decrypt(ciphertext));
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Invalid decrypted wishlist response.');
  }
  return result;
}

async function request(operation, payload) {
  const withEncryption = await getEncryption(operation);
  const text = JSON.stringify(payload);
  const encrypted = await withEncryption((crypto) => {
    const value = crypto.encrypt(text);
    if (typeof value !== 'string' || !value.trim()) throw new Error('Wishlist encryption failed.');
    return value;
  });

  const { apiUrl, accessToken } = await getApiAccess();
  const response = await fetch(new URL(`${apiPath}/${operation}`, apiUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Auth: `Bearer ${accessToken}`,
      BusinessCorelationId: window.crypto.randomUUID(),
    },
    body: JSON.stringify({ payload: encrypted }),
  });
  if (response.status === 401) clearApiToken();
  if (!response.ok) throw new Error(`Wishlist request failed (${response.status}).`);
  const ciphertext = encryptedResponse(await response.text());
  const result = await withEncryption((crypto) => decryptResponse(crypto, ciphertext));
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
  const result = await request('retrieveWishlist', {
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
  const result = await request('addToWishlist', {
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
  await request('deleteFromWishlist', {
    mobileNumber: mobileNumber(session),
    wishlistBasketNo: saved.wishlistBasketNo,
    wishlistBasketRowNo: saved.wishlistBasketRowNo,
  });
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
