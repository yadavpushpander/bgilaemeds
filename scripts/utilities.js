import { getMetadata } from './aem.js';
import { getUserId, isPreviewHost } from './session.js';

// Site configuration
const PROD_HOSTS = ['www.bajajgeneralinsurance.com', 'bajajgeneralinsurance.com'];

export function isProduction(hostname = window.location.hostname) {
  return PROD_HOSTS.includes(hostname) || hostname.endsWith('.aem.live');
}

export const ENV = isProduction() ? 'prod' : 'dev';

function getLaunchUrl() {
  const value = getMetadata('launch-script').trim();
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.host === 'assets.adobedtm.com' ? url.href : '';
  } catch {
    return '';
  }
}

export const LAUNCH_URL = getLaunchUrl();

// Read only the expected string assignments. Never execute the metadata as JavaScript.
function initVapt() {
  // Some AEM pages omit the final IV quote. Only repair a trailing token value.
  const source = getMetadata('vapt-script').trim().replace(
    /(window\.USER_DATA_IV\s*=\s*"(?:[\w|-]|\\u[\da-fA-F]{4})+)$/,
    '$1"',
  );
  const assignment = /window\.(demoresource|USER_DATA_KEY|USER_DATA_IV)\s*=\s*("(?:[^"\\]|\\.)*")/g;
  const values = {};
  try {
    Array.from(source.matchAll(assignment)).forEach(([, key, value]) => {
      values[key] = JSON.parse(value);
    });
  } catch {
    return;
  }
  if (values.demoresource && values.USER_DATA_KEY && values.USER_DATA_IV) {
    Object.assign(window, values);
  }
}

initVapt();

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

export function initFirstVisit() {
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

/*
 * Extra SEO tags from Page Properties (fields seo-*, published as <meta name="seo-...">),
 * turned into the standard tags in the head:
 *   seo-canonical     -> <link rel="canonical"> and og:url
 *   seo-og-type       -> og:type
 *   seo-og-site-name  -> og:site_name
 *   seo-og-image      -> og:image, og:image:secure_url and twitter:image
 *   seo-twitter-card  -> twitter:card
 *   seo-twitter-site  -> twitter:site
 *   seo-twitter-url   -> twitter:url
 * Empty fields leave the default tags unchanged.
 */

function setMeta(attr, key, value) {
  let meta = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attr, key);
    document.head.append(meta);
  }
  meta.content = value;
}

function setCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = href;
}

const SEO_FIELDS = {
  'seo-canonical': (v) => {
    setCanonical(v);
    setMeta('property', 'og:url', v);
  },
  'seo-og-type': (v) => setMeta('property', 'og:type', v),
  'seo-og-site-name': (v) => setMeta('property', 'og:site_name', v),
  'seo-og-image': (v) => {
    setMeta('property', 'og:image', v);
    setMeta('property', 'og:image:secure_url', v);
    setMeta('name', 'twitter:image', v);
  },
  'seo-twitter-card': (v) => setMeta('name', 'twitter:card', v),
  'seo-twitter-site': (v) => setMeta('name', 'twitter:site', v),
  'seo-twitter-url': (v) => setMeta('name', 'twitter:url', v),
};

export function applySeoMeta() {
  Object.entries(SEO_FIELDS).forEach(([name, apply]) => {
    const value = getMetadata(name);
    if (value) apply(value);
    document.head.querySelector(`meta[name="${name}"]`)?.remove();
  });
}

/**
 * Normalizes fragment markup so header/footer decoration works the same on the
 * local preview (plain authored HTML) and on Edge Delivery (rendered HTML):
 *  - <li><p>inline content</p>...</li>  ->  <li>inline content...</li>
 *  - <strong><a>text</a></strong>       ->  <a><strong>text</strong></a>
 *  - <picture>...<img></picture>        ->  <img> (keeps the optimized fallback src)
 * @param {Element} root fragment root
 */
export function normalizeFragmentMarkup(root) {
  root.querySelectorAll('picture').forEach((picture) => {
    const img = picture.querySelector('img');
    if (img) picture.replaceWith(img);
  });
  // image-only paragraph followed by a link whose text matches the image alt:
  // <p><img alt="X"></p><p><a href="…">X</a></p>  ->  <p><a href="…"><img alt="X"></a></p>
  // (authors keep image and link separate because a link wrapping only an image
  // does not survive the AEM content package)
  const norm = (t) => (t || '').replace(/\s+/g, ' ').trim().toLowerCase();
  root.querySelectorAll('p').forEach((p) => {
    const img = p.children.length === 1 && p.firstElementChild.tagName === 'IMG' ? p.firstElementChild : null;
    if (!img || p.textContent.trim()) return;
    const next = p.nextElementSibling;
    const link = next && next.tagName === 'P' && next.children.length === 1
      && next.firstElementChild.tagName === 'A' ? next.firstElementChild : null;
    if (!link || norm(next.textContent) !== norm(link.textContent)) return;
    if (!img.alt || norm(link.textContent) !== norm(img.alt)) return;
    link.replaceChildren(img);
    p.remove();
  });
  root.querySelectorAll('li > p').forEach((p) => {
    p.replaceWith(...p.childNodes);
  });
  root.querySelectorAll('strong').forEach((strong) => {
    const link = strong.children.length === 1 && strong.firstElementChild.tagName === 'A'
      ? strong.firstElementChild : null;
    if (!link || strong.textContent.trim() !== link.textContent.trim()) return;
    const inner = document.createElement('strong');
    inner.append(...link.childNodes);
    link.append(inner);
    strong.replaceWith(link);
  });
  // whitespace-only text nodes left behind by unwrapping are harmless, but drop
  // empty headings ids so decoration never depends on generated ids
  root.querySelectorAll('h2[id], h3[id]').forEach((h) => h.removeAttribute('id'));
}

/** Link both brand logos to the public homepage, including on preview hosts. */
export function appendBrandLogo(brand, image, authoredLink) {
  if (!image && !authoredLink) return;
  const link = authoredLink || document.createElement('a');
  link.href = 'https://www.bajajgeneralinsurance.com/';
  if (image) {
    if (!image.alt.trim()) image.alt = 'Bajaj General Insurance';
    if (!link.contains(image)) link.replaceChildren(image);
  }
  brand.append(link);
}

// Accessible card tabs
let cardTabCount = 0;

function activateTab(panels, selected) {
  panels.forEach((panel, tab) => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
  });
}

function navigateTabs(event) {
  const tabs = [...event.currentTarget.children];
  const index = tabs.indexOf(event.target);
  const positions = {
    ArrowLeft: (index + tabs.length - 1) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  const next = tabs[positions[event.key]];
  if (!next) return;
  event.preventDefault();
  next.click();
  next.focus();
}

/** Build accessible tabs for grouped cards, with the first panel visible. */
export function buildCardTabs(block, groups, { className, label: title, intro }, render) {
  cardTabCount += 1;
  const panels = new Map();
  const tabs = document.createElement('div');
  tabs.className = className;
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', title);
  tabs.addEventListener('keydown', navigateTabs);
  block.replaceChildren();
  (intro || block).append(tabs);

  groups.forEach((cards, label) => {
    const id = `${className}-${cardTabCount}-${tabs.childElementCount}`;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = `${id}-tab`;
    tab.textContent = label;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', id);
    tab.addEventListener('click', () => activateTab(panels, tab));
    tabs.append(tab);

    const panel = document.createElement('div');
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panels.set(tab, panel);
    panel.hidden = panels.size > 1;
    block.append(panel);
    render(panel, cards, label);
  });
  activateTab(panels, tabs.firstElementChild);
}

/*
 * Site search (shared by the header dropdown and the search-results block), matching live:
 * - typing in the header dropdown lists "Suggested" titles (solrsearch?searchOperation=suggest);
 * - Enter, or picking a suggestion, opens the results page (/search-results?searchvalue=…),
 *   which pages through solrsearch?searchOperation=search&start=<page>&category=<page|document>.
 * Where the search service is not reachable (preview domains), the site's query index is used.
 * Logged-in visitors also see their recent searches when the box is empty.
 */

export const searchPagePath = '/search-results';
const pageSize = 10;
// Bajaj's search service lives on the live domain. Other domains (Edge Delivery preview/live)
// can only read it once Bajaj allows them (CORS); until then the query index is used.
const liveOrigin = 'https://www.bajajgeneralinsurance.com';
const searchService = `${liveOrigin}/bin/api/v2/solrsearch`;
let indexRequest;

/** Text of an HTML snippet from the search service, without its markup. */
export function plainText(html) {
  if (typeof html !== 'string') return '';
  return new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
}

/** The snippet as text nodes, with the service's highlighted words wrapped in <mark>. */
export function highlighted(html) {
  const fragment = document.createDocumentFragment();
  if (typeof html !== 'string') return fragment;
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.childNodes.forEach((node) => {
    const text = node.textContent.replace(/\s+/g, ' ');
    if (!text.trim() && node.nodeType !== Node.TEXT_NODE) return;
    if (node.nodeType === Node.ELEMENT_NODE) {
      const mark = document.createElement('mark');
      mark.textContent = text;
      fragment.append(mark);
    } else {
      fragment.append(text);
    }
  });
  return fragment;
}

/** Link for a result: live AEM paths (/content/revampbagic/us/en/x.html) become site paths. */
export function resultUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    if (url.origin === window.location.origin) {
      url.pathname = url.pathname
        .replace(/^\/content\/(revampbagic\/us\/en|bagic\/en)(?=\/)/, '')
        .replace(/\.html$/, '') || '/';
    }
    return url.href;
  } catch {
    return '';
  }
}

export function searchUrl(query, category = '') {
  const url = new URL(searchPagePath, window.location.origin);
  url.searchParams.set('searchvalue', query);
  if (category) url.searchParams.set('category', category);
  return url.href;
}

function loadIndex() {
  indexRequest ||= fetch('/query-index.json').then((response) => {
    if (!response.ok) throw new Error('Search index unavailable');
    return response.json();
  }).then((index) => {
    if (!Array.isArray(index.data)) throw new Error('Search index empty');
    return index.data;
  }).catch((error) => {
    indexRequest = undefined;
    throw error;
  });
  return indexRequest;
}

async function searchIndex(query, operation, page, category) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (await loadIndex()).filter(({
    path, title, description, robots,
  }) => (
    typeof path === 'string'
    && !/\bnoindex\b/i.test(robots || '')
    && !/^\/(nav|footer)(\/|$)|\/fragments\//.test(path)
    && (!category || (category === 'document') === /\.pdf$/i.test(path))
    && words.every((word) => `${title || ''} ${description || ''} ${path.replace(/[-/]/g, ' ')}`
      .toLowerCase().includes(word))
  )).map(({ path, title, description }) => ({
    title: title || path.split('/').filter(Boolean).pop()?.replace(/[-.]/g, ' ') || 'Home',
    description: description || '',
    url: path,
  }));
  if (operation === 'suggest') return { results: matches.slice(0, pageSize) };
  const first = page * pageSize;
  return {
    results: matches.slice(first, first + pageSize),
    totalResults: matches.length,
    start: first + 1,
    pageSize,
  };
}

/**
 * Suggestions or one page of results.
 * @returns {{results: object[], totalResults?: number, start?: number, pageSize?: number}}
 */
export async function searchSite({
  query, operation = 'search', page = 0, category = '', signal,
}) {
  const params = new URLSearchParams({ searchOperation: operation, searchKey: query });
  if (operation === 'search') params.set('start', page);
  if (category) params.set('category', category);
  try {
    const response = await fetch(`${searchService}?${params}`, { signal });
    if (!response.ok || !/json/.test(response.headers.get('content-type') || '')) {
      throw new Error('Search service unavailable');
    }
    const data = await response.json();
    if (operation === 'suggest') {
      const list = Array.isArray(data) ? data : data.suggestions;
      if (!Array.isArray(list)) throw new Error('Unexpected suggest response');
      return { results: list };
    }
    if (!Array.isArray(data.results)) throw new Error('Unexpected search response');
    return {
      results: data.results,
      totalResults: Number(data.totalResults) || 0,
      start: Number(data.start) || page * pageSize + 1,
      pageSize: Number(data.offset) || pageSize,
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return searchIndex(query, operation, page, category);
  }
}

/** Recent searches of the logged-in visitor; pass a query to record it. */
export function recentSearches(query) {
  const user = getUserId();
  if (!user) return [];
  try {
    const key = `bgen-search:${user}`;
    const stored = JSON.parse(localStorage.getItem(key));
    const recent = Array.isArray(stored) ? stored.filter((value) => typeof value === 'string') : [];
    if (query) {
      const next = [query, ...recent.filter((value) => value !== query)].slice(0, 5);
      localStorage.setItem(key, JSON.stringify(next));
    }
    return recent;
  } catch {
    return [];
  }
}
