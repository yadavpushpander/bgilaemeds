/*
 * Site search (shared by the header dropdown and the search-results block), matching live:
 * - typing in the header dropdown lists "Suggested" titles (solrsearch?searchOperation=suggest);
 * - Enter, or picking a suggestion, opens the results page (/search-results?searchvalue=…),
 *   which pages through solrsearch?searchOperation=search&start=<page>&category=<page|document>.
 * Where the search service is not reachable (preview domains), the site's query index is used.
 * Logged-in visitors also see their recent searches when the box is empty.
 */
import { getUserId } from './session.js';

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
