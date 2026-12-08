import { getUserId, productUrl } from '../../scripts/wishlist.js';

const pageSize = 10;
let indexRequest;

function searchNavigation() {
  const pages = new Map();
  document.querySelectorAll('header .nav-panel a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    const title = link.textContent.trim();
    if (href.startsWith('#') || !productUrl(href) || !title) return;
    const url = new URL(href, window.location.href);
    if (url.origin === window.location.origin) {
      pages.set(url.pathname, { path: url.pathname, title });
    }
  });
  if (!pages.size) throw new Error('No navigation links available for search');
  return { data: [...pages.values()] };
}

async function searchIndex(query, start, category) {
  indexRequest ||= fetch('/query-index.json').then((response) => {
    if (!response.ok) throw new Error('Search index unavailable');
    return response.json();
  }).then((index) => {
    if (!Array.isArray(index.data) || !index.data.length) throw new Error('Search index empty');
    return index;
  }).catch((error) => {
    indexRequest = undefined;
    throw error;
  });
  const index = await indexRequest.catch(searchNavigation);
  const words = query.toLowerCase().split(/\s+/);
  const matches = index.data.filter(({
    path, title, description, robots,
  }) => (
    typeof path === 'string' && !/\bnoindex\b/i.test(robots || '')
    && (!category || path.startsWith(`/${category}/`))
    && words.every((word) => `${title || ''} ${description || ''} ${path.replace(/[-/]/g, ' ')}`
      .toLowerCase().includes(word))
  )).map(({ path, title, description }) => ({
    title: title || path.split('/').filter(Boolean).pop()?.replace(/[-.]/g, ' ') || 'Home',
    description,
    url: path,
  }));
  return { results: matches.slice(start, start + pageSize), totalResults: matches.length };
}

export async function searchSite(query, operation, start, signal, category = '') {
  const params = new URLSearchParams({ searchOperation: operation, searchKey: query });
  if (operation === 'search') params.set('start', start);
  if (category) params.set('category', category);
  try {
    const response = await fetch(`/bin/api/v2/solrsearch?${params}`, { signal });
    if (!response.ok) throw new Error('Search API unavailable');
    const data = await response.json();
    if (operation === 'suggest' && Array.isArray(data.suggestions || data)) {
      return { results: data.suggestions || data };
    }
    if (!Array.isArray(data.results)) throw new Error('Unexpected search response');
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    return searchIndex(query, start, category);
  }
}

function recentSearches(query) {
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

export default function bindSearch(form, input, panel) {
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const list = document.createElement('ul');
  const more = document.createElement('button');
  more.type = 'button';
  more.textContent = 'Show more results';
  more.hidden = true;
  panel.append(status, list, more);

  let timer;
  let controller;
  let nextStart = 0;

  function renderChoices(choices) {
    choices.forEach((item) => {
      const label = typeof item === 'string' ? item : item?.title;
      if (!label) return;
      const button = document.createElement('button');
      const row = document.createElement('li');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        input.value = label;
        form.requestSubmit();
        input.focus();
      });
      row.append(button);
      list.append(row);
    });
  }

  async function run(operation, start = 0) {
    clearTimeout(timer);
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    const query = input.value.trim();
    if (!start) list.replaceChildren();
    more.hidden = true;
    status.textContent = '';
    if (!query) {
      const recent = recentSearches();
      if (recent.length) status.textContent = 'Recent searches';
      renderChoices(recent);
      return;
    }
    if (operation === 'suggest' && query.length < 2) return;
    if (operation === 'search') status.textContent = 'Searching…';

    try {
      const { results, totalResults } = await searchSite(query, operation, start, signal);
      if (signal.aborted) return;
      if (operation === 'suggest') {
        renderChoices(results.slice(0, 5));
        return;
      }
      recentSearches(query);
      results.forEach((result) => {
        const url = productUrl(result?.url);
        if (!url || !result.title) return;
        const link = document.createElement('a');
        link.href = url;
        link.textContent = result.title;
        const row = document.createElement('li');
        row.append(link);
        if (result.description) {
          const description = document.createElement('p');
          description.textContent = result.description;
          row.append(description);
        }
        list.append(row);
      });
      nextStart = start + results.length;
      more.hidden = !results.length || nextStart >= Number(totalResults || 0);
      status.textContent = list.children.length ? `${totalResults ?? list.children.length} results` : 'No results found.';
    } catch {
      if (!signal.aborted && operation === 'search') status.textContent = 'Search is unavailable. Please try again.';
    }
  }

  input.addEventListener('focus', () => { if (!input.value.trim()) run('suggest'); });
  input.addEventListener('input', () => {
    controller?.abort();
    clearTimeout(timer);
    list.replaceChildren();
    more.hidden = true;
    status.textContent = '';
    timer = setTimeout(() => run('suggest'), 200);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run('search');
  });
  more.addEventListener('click', () => {
    input.focus();
    run('search', nextStart);
  });
}
