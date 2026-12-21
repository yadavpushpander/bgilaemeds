const STORE_LINK = /play\.google|onelink\.to|apps\.apple|itunes\.apple/i;

/**
 * Decorates an app-store text link as a two-line badge ("Get it on" / "Google Play").
 * @param {HTMLAnchorElement} a the store link
 */
function decorateStoreLink(a) {
  const label = a.textContent.trim();
  const store = /apple|app store/i.test(`${a.href} ${label}`) ? 'apple' : 'google';
  const match = label.match(/^(.*\bon(?: the)?)\s+(.+)$/i);
  const icon = document.createElement('span');
  icon.className = `columns-promo-store-icon columns-promo-store-icon-${store}`;
  icon.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.className = 'columns-promo-store-text';
  if (match) {
    const [, subText, nameText] = match;
    const sub = document.createElement('span');
    sub.className = 'columns-promo-store-sub';
    sub.textContent = subText;
    const main = document.createElement('span');
    main.className = 'columns-promo-store-name';
    main.textContent = nameText;
    text.append(sub, main);
  } else {
    text.textContent = label;
  }
  a.setAttribute('aria-label', label);
  a.replaceChildren(icon, text);
}

/**
 * Promo banner: illustration column beside heading, text and CTA (or store badges).
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const cols = [...(block.firstElementChild?.children || [])];
  block.classList.add(`columns-promo-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pics = col.querySelectorAll('picture');
      const picOnly = pics.length === 1 && col.textContent.trim() === '' && !col.querySelector('a');
      col.classList.add(picOnly ? 'columns-promo-img-col' : 'columns-promo-text-col');
    });
  });

  block.querySelectorAll('.columns-promo-text-col').forEach((col) => {
    const ctas = [];
    col.querySelectorAll('p').forEach((p) => {
      // Authors may paste bullets as plain text, separated by line breaks.
      if (p.textContent.trim().startsWith('•') && !p.querySelector(':not(br)')) {
        const lines = [...p.childNodes].map((node) => node.textContent.trim()).filter(Boolean);
        if (lines.every((line) => line.startsWith('•'))) {
          const list = document.createElement('ul');
          lines.forEach((line) => {
            const item = document.createElement('li');
            item.textContent = line.slice(1).trim();
            list.append(item);
          });
          p.replaceWith(list);
          return;
        }
      }
      const links = [...p.querySelectorAll('a')];
      if (!links.length || links.some((a) => a.textContent.trim() !== p.textContent.trim() && p.textContent.trim() !== '')) return;
      // paragraphs holding only linked images (e.g. app store badges) render inline
      if (links.every((a) => a.querySelector('picture, img')) && p.textContent.trim() === '') {
        p.classList.add('columns-promo-badges');
      } else if (links.length === 1 && STORE_LINK.test(links[0].href)) {
        p.classList.add('columns-promo-store');
        decorateStoreLink(links[0]);
        ctas.push(p);
      } else if (links.length === 1) {
        p.classList.add('columns-promo-cta');
      }
    });

    // group consecutive store badges side by side
    if (ctas.length > 1) {
      const group = document.createElement('div');
      group.className = 'columns-promo-stores';
      ctas[0].before(group);
      group.append(...ctas);
    }
  });
}
