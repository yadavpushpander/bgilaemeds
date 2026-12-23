/*
 * Header search dropdown: "Suggested" titles while typing (recent searches for logged-in
 * visitors when the box is empty); Enter or a suggestion opens the search results page.
 */
import {
  highlighted, plainText, recentSearches, searchSite, searchUrl,
} from '../../scripts/utilities.js';

export default function bindSearch(form, input, panel) {
  const heading = document.createElement('p');
  heading.className = 'nav-search-heading';
  const list = document.createElement('ul');
  list.className = 'nav-search-suggestions';
  list.setAttribute('aria-labelledby', 'nav-search-heading');
  heading.id = 'nav-search-heading';
  panel.append(heading, list);

  let timer;
  let controller;

  const openResults = (query) => {
    if (!query) return;
    recentSearches(query);
    window.location.assign(searchUrl(query));
  };

  // items: { label, html } — html carries the service's highlight of the typed word
  function render(title, items) {
    panel.scrollTop = 0;
    list.replaceChildren();
    heading.textContent = items.length ? title : '';
    items.forEach(({ label, html }) => {
      const link = document.createElement('a');
      link.href = searchUrl(label);
      link.append(html ? highlighted(html) : label);
      link.addEventListener('click', () => recentSearches(label));
      const row = document.createElement('li');
      row.append(link);
      list.append(row);
    });
  }

  async function suggest() {
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    const query = input.value.trim();
    if (!query) {
      render('Recent searches', recentSearches().map((label) => ({ label })));
      return;
    }
    if (query.length < 3) {
      render('', []);
      return;
    }
    try {
      const { results } = await searchSite({ query, operation: 'suggest', signal });
      if (signal.aborted) return;
      const seen = new Set();
      const items = results.map((item) => {
        const html = typeof item === 'string' ? item : item?.title;
        return { label: plainText(html), html };
      }).filter(({ label }) => label && !seen.has(label) && seen.add(label));
      render('Suggested', items);
    } catch {
      if (!signal.aborted) render('', []);
    }
  }

  input.addEventListener('focus', () => { if (!input.value.trim()) suggest(); });
  input.addEventListener('input', () => {
    controller?.abort();
    clearTimeout(timer);
    timer = setTimeout(suggest, 200);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    openResults(input.value.trim());
  });
}
