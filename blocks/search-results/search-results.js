import {
  highlighted, plainText, recentSearches, resultUrl, searchSite,
} from '../../scripts/utilities.js';

const tabs = [['', 'All'], ['page', 'Webpages'], ['document', 'Documents']];
const pageWindow = 5;

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function readState() {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category') || '';
  return {
    query: (params.get('searchvalue') || '').trim(),
    category: tabs.some(([value]) => value === category) ? category : '',
    page: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
  };
}

function writeState({ query, category, page }) {
  const url = new URL(window.location.href);
  url.searchParams.set('searchvalue', query);
  if (category) url.searchParams.set('category', category);
  else url.searchParams.delete('category');
  if (page > 1) url.searchParams.set('page', page);
  else url.searchParams.delete('page');
  window.history.pushState(null, '', url);
}

/**
 * Search results page (live: /search-results.html?searchvalue=…).
 * Authored rows (both optional): 1. search box placeholder, 2. text shown when nothing matches.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const [placeholderRow, emptyRow] = [...block.children];
  const placeholder = placeholderRow?.textContent.trim() || 'Find your perfect insurance';
  const empty = el('div', 'search-results-empty');
  const emptyCell = emptyRow?.querySelector(':scope > div');
  if (emptyCell?.textContent.trim()) empty.append(...emptyCell.childNodes);
  else empty.append(el('p', '', 'No results found. Try a different search.'));
  empty.hidden = true;

  const input = el('input');
  input.type = 'search';
  input.name = 'searchvalue';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);
  const submit = el('button', 'search-results-submit');
  submit.type = 'submit';
  submit.setAttribute('aria-label', 'Search');
  const form = el('form', 'search-results-form', input, submit);
  form.setAttribute('role', 'search');

  const summary = el('p', 'search-results-summary');
  summary.setAttribute('role', 'status');
  const tabList = el('div', 'search-results-tabs');
  tabList.setAttribute('role', 'group');
  tabList.setAttribute('aria-label', 'Result type');
  const list = el('ul', 'search-results-list');
  const pager = el('nav', 'search-results-pages');
  pager.setAttribute('aria-label', 'Search result pages');
  const body = el('div', 'search-results-body', summary, tabList, list, empty, pager);
  block.replaceChildren(el('div', 'search-results-band', form), body);

  let state = readState();
  let controller;

  function renderTabs() {
    tabList.replaceChildren(...tabs.map(([value, label]) => {
      const tab = el('button', 'search-results-tab', label);
      tab.type = 'button';
      tab.setAttribute('aria-pressed', String(value === state.category));
      tab.addEventListener('click', () => {
        if (value === state.category) return;
        state = { ...state, category: value, page: 1 };
        writeState(state);
        // eslint-disable-next-line no-use-before-define
        load();
      });
      return tab;
    }));
    tabList.hidden = !state.query;
  }

  function pageButton(label, page, { current = false, name } = {}) {
    const button = el('button', 'search-results-page', label);
    button.type = 'button';
    if (name) button.setAttribute('aria-label', name);
    if (current) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => {
      state = { ...state, page };
      writeState(state);
      // eslint-disable-next-line no-use-before-define
      load();
      block.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return button;
  }

  function renderPager(total, pageSize) {
    const pages = Math.ceil(total / pageSize);
    pager.replaceChildren();
    if (pages < 2) return;
    const centred = state.page - Math.floor(pageWindow / 2);
    const first = Math.max(1, Math.min(centred, pages - pageWindow + 1));
    const last = Math.min(pages, first + pageWindow - 1);
    if (state.page > 1) pager.append(pageButton('‹', state.page - 1, { name: 'Previous page' }));
    for (let page = first; page <= last; page += 1) {
      pager.append(pageButton(String(page), page, { current: page === state.page, name: `Page ${page}` }));
    }
    if (state.page < pages) pager.append(pageButton('›', state.page + 1, { name: 'Next page' }));
  }

  function renderResults(results) {
    list.replaceChildren(...results.map((result) => {
      const url = resultUrl(result?.url);
      const title = plainText(result?.title) || plainText(result?.name);
      if (!url || !title) return null;
      const link = el('a', 'search-results-title', title);
      link.href = url;
      const item = el('li', '', link);
      const snippet = plainText(result.highlight) ? result.highlight : result.description;
      if (plainText(snippet)) item.append(el('p', 'search-results-snippet', highlighted(snippet)));
      return item;
    }).filter(Boolean));
  }

  async function load() {
    input.value = state.query;
    renderTabs();
    list.replaceChildren();
    pager.replaceChildren();
    empty.hidden = true;
    if (!state.query) {
      summary.textContent = '';
      return;
    }
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    summary.textContent = 'Searching…';
    try {
      const {
        results, totalResults, start, pageSize,
      } = await searchSite({
        query: state.query, page: state.page - 1, category: state.category, signal,
      });
      if (signal.aborted) return;
      renderResults(results);
      const shown = list.children.length;
      if (!shown) {
        summary.textContent = 'Showing 0 results';
        empty.hidden = false;
        return;
      }
      summary.textContent = `Showing ${start}-${start + shown - 1} of ${totalResults} results`;
      renderPager(totalResults, pageSize);
    } catch {
      if (!signal.aborted) summary.textContent = 'Search is unavailable. Please try again.';
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) return;
    recentSearches(query);
    state = { query, category: state.category, page: 1 };
    writeState(state);
    load();
  });
  window.addEventListener('popstate', () => {
    state = readState();
    load();
  });

  load();
}
