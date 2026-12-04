export default function decorate(block) {
  const trail = block.querySelector(':scope > div > div > :is(ol, ul)');
  if (!trail?.lastElementChild) return;

  const list = document.createElement('ol');
  [...trail.attributes].forEach(({ name, value }) => list.setAttribute(name, value));
  list.append(...trail.childNodes);
  list.setAttribute('role', 'list');

  const current = list.lastElementChild;
  (current.querySelector('a') || current).setAttribute('aria-current', 'page');

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  trail.replaceWith(nav);
  nav.append(list);
}
