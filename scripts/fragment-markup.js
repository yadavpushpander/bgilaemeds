/**
 * Normalizes fragment markup so header/footer decoration works the same on the
 * local preview (plain authored HTML) and on Edge Delivery (rendered HTML):
 *  - <li><p>inline content</p>...</li>  ->  <li>inline content...</li>
 *  - <strong><a>text</a></strong>       ->  <a><strong>text</strong></a>
 *  - <picture>...<img></picture>        ->  <img> (keeps the optimized fallback src)
 * @param {Element} root fragment root
 */
export default function normalizeFragmentMarkup(root) {
  root.querySelectorAll('picture').forEach((picture) => {
    const img = picture.querySelector('img');
    if (img) picture.replaceWith(img);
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
