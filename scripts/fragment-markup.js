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
