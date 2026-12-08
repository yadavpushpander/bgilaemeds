/*
 * Third-party integrations, mirroring www.bajajgeneralinsurance.com:
 *  1. Adobe Client Data Layer "pageLoad" event (same shape as the live site)
 *  2. GoTrust consent shim + cookie banner (privacyhub.bajajgeneral.com)
 *  3. Adobe Launch (Adobe Analytics, Web SDK, Audience Manager, and the Google /
 *     Facebook tags that Launch manages, which honour GoTrust consent mode)
 *
 * Load order matches the live site: the data layer and the consent shim come first,
 * Launch only after the shim has loaded.
 */

export const MARTECH_CONFIG = {
  consent: {
    shim: 'https://privacyhub.bajajgeneral.com/gotrust-consent-shim.js',
    banner: 'https://privacyhub.bajajgeneral.com/cookie-banner.bundle.js',
    init: {
      domainUrl: 'https://www.bajajgeneralinsurance.com',
      environment: 'https://privacyhub.bajajgeneral.com',
      domain_id: '4',
    },
  },
  launch: 'https://assets.adobedtm.com/e46a503b2bb2/415aac88fda9/launch-248e8f6add2a.min.js',
  homePageName: 'general-insurance',
  language: 'English',
};

function scriptNonce() {
  const withNonce = document.querySelector('script[nonce]');
  return withNonce ? withNonce.nonce || withNonce.getAttribute('nonce') : '';
}

function loadExternalScript(src, attrs = {}) {
  const existing = document.querySelector(`script[src="${src}"]`);
  if (existing) return existing.loadPromise || Promise.resolve();
  const script = document.createElement('script');
  script.src = src;
  const nonce = scriptNonce();
  if (nonce) script.nonce = nonce;
  Object.entries(attrs).forEach(([k, v]) => script.setAttribute(k, v));
  script.loadPromise = new Promise((resolve, reject) => {
    script.addEventListener('load', resolve);
    script.addEventListener('error', reject);
  });
  document.head.append(script);
  return script.loadPromise;
}

/* page path segments without the local "/content" prefix and ".html" suffix */
function pageSegments() {
  let path = window.location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
  if (path.startsWith('/content/')) path = path.slice('/content'.length);
  return path.split('/').filter(Boolean).filter((s) => s !== 'index');
}

/**
 * Pushes the pageLoad event to the Adobe Client Data Layer (once per page).
 */
export function initDataLayer() {
  window.adobeDataLayer = window.adobeDataLayer || [];
  if (window.adobeDataLayer.some((e) => e && e.event === 'pageLoad')) return;
  const segments = pageSegments();
  const pageName = segments.length ? segments.join(':') : MARTECH_CONFIG.homePageName;
  const siteSection = segments[0] || MARTECH_CONFIG.homePageName;
  const siteSubsection = segments[1] || siteSection;
  window.adobeDataLayer.push({
    event: 'pageLoad',
    eventInfo: { eventName: 'pageLoad' },
    productInfo: { productName: '', productId: '' },
    userInfo: {
      status: 'guest', id: '', loginMethod: '', profileCompletion: '', category: '',
    },
    dynamicFields: { agentName: '' },
    pageInfo: {
      pageName, siteSection, siteSubsection, language: MARTECH_CONFIG.language,
    },
  });
}

function mountCookieBanner() {
  let el = document.getElementById('gotrust-cookie-banner');
  if (!el) {
    el = document.createElement('div');
    el.id = 'gotrust-cookie-banner';
    el.dataset.consentBanner = 'gotrust';
    document.body.append(el);
  }
  // eslint-disable-next-line no-underscore-dangle
  if (el.__gotrustMounted || !window.CookieBanner?.init) return Boolean(el.__gotrustMounted);
  window.CookieBanner.init('#gotrust-cookie-banner', MARTECH_CONFIG.consent.init);
  return true;
}

/**
 * Loads the GoTrust consent shim and cookie banner. Resolves once the shim is loaded,
 * so tags loaded afterwards see the consent defaults.
 * @returns {Promise<void>}
 */
export function loadConsent() {
  if (window.bgilConsentReady) return window.bgilConsentReady;
  window.bgilConsentReady = (async () => {
    try {
      await loadExternalScript(MARTECH_CONFIG.consent.shim, { 'data-safe': 'true' });
      await loadExternalScript(MARTECH_CONFIG.consent.banner, { 'data-safe': 'true' });
      if (!mountCookieBanner()) {
        window.addEventListener('CookieBannerReady', mountCookieBanner, { once: true });
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('consent scripts failed to load', e);
    }
  })();
  return window.bgilConsentReady;
}

/**
 * Loads Adobe Launch after the consent shim.
 * @returns {Promise<void>}
 */
export async function loadLaunch() {
  initDataLayer();
  await loadConsent();
  try {
    await loadExternalScript(MARTECH_CONFIG.launch, { async: '' });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('Adobe Launch failed to load', e);
  }
}

/**
 * Opens the cookie preferences dialog when the consent manager is available.
 */
export function openCookiePreferences() {
  if (typeof window.showGoTrustCookiePreferences === 'function') {
    window.showGoTrustCookiePreferences(true);
  } else if (window.OneTrust?.ToggleInfoDisplay) {
    window.OneTrust.ToggleInfoDisplay();
  }
}

// same global as the live site (used by its "Manage Cookie Settings" links)
window.openCookiePreferences = window.openCookiePreferences || openCookiePreferences;
