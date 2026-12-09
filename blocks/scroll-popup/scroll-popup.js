import { createOptimizedPicture } from '../../scripts/aem.js';
import { isAuthorHost } from '../../scripts/session.js';
import { isFirstVisit, popupShownKey, scrollPercent } from '../../scripts/first-visit.js';

/* live content (Adobe Target activity 847137), used for fields the author leaves empty */
const defaults = {
  image: 'https://www.bajajgeneralinsurance.com/content/dam/revampbagic/adobe-target/Health.png',
  imageAlt: 'Family protection illustration',
  text: `<h2>Health Insurance for Every Stage of Life</h2>
    <p>Uncompromised care for your family’s health. Comprehensive coverage to fight medical bills</p>
    <ul><li>Plans starting at ₹15/day*</li><li>Individual and Family Health Plans</li>
    <li>Cashless treatment at 18,400+ Network Hospitals</li>
    <li>Add-ons for international cover, riders for dental, diet, emotional wellness &amp; more</li></ul>`,
  label: 'Get Quote',
  href: 'https://www.bajajgeneralinsurance.com/health-buy/sign-in',
  threshold: 55,
};
let popupCount = 0;

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function pushEvent(event, details) {
  window.adobeDataLayer = window.adobeDataLayer || [];
  window.adobeDataLayer.push({ event, eventInfo: { eventName: event }, ...details });
}

function wasShown() {
  try {
    return Boolean(localStorage.getItem(popupShownKey));
  } catch {
    return true;
  }
}

function markShown() {
  try {
    localStorage.setItem(popupShownKey, String(Date.now()));
  } catch {
    // storage unavailable: the popup may show again on a later page
  }
}

/**
 * Popup shown once when the visitor scrolls past a share of the page (live: 55%).
 * First visit only, at most once per visitor.
 * Rows (all optional): 1. image, 2. text (heading as the title, a paragraph and a list of
 * points), 3. button link, 4. scroll threshold in %.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const [imageRow, textRow, linkRow, thresholdRow] = [...block.children];
  const authoredImg = imageRow?.querySelector('img');
  const textCell = textRow?.querySelector(':scope > div');
  const link = linkRow?.querySelector('a[href]');
  const threshold = Number.parseFloat(thresholdRow?.textContent) || defaults.threshold;
  popupCount += 1;
  const titleId = `scroll-popup-title-${popupCount}`;

  // Edge Delivery images are optimized; images on other hosts (DAM, live site) are used as is
  const sameOrigin = authoredImg && new URL(authoredImg.src, window.location.href).origin
    === window.location.origin;
  let picture;
  if (sameOrigin) {
    picture = createOptimizedPicture(authoredImg.src, authoredImg.alt, false, [{ width: '400' }]);
  } else {
    picture = el('img');
    picture.src = authoredImg?.src || defaults.image;
    picture.alt = authoredImg ? authoredImg.alt : defaults.imageAlt;
  }
  const img = picture.querySelector('img') || picture;
  img.addEventListener('error', () => { picture.hidden = true; });

  const content = el('div', 'scroll-popup-content');
  if (textCell?.textContent.trim()) content.append(...textCell.childNodes);
  else content.insertAdjacentHTML('beforeend', defaults.text);
  content.querySelectorAll('ul').forEach((ul) => ul.classList.add('scroll-popup-points'));
  const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
  heading?.classList.add('scroll-popup-title');
  if (heading) heading.id = titleId;
  const title = heading?.textContent.trim() || 'Popup';

  const cta = el('a', 'scroll-popup-cta', (link || linkRow)?.textContent.trim() || defaults.label);
  cta.append(el('span', 'scroll-popup-arrow', '→'));
  cta.querySelector('.scroll-popup-arrow').setAttribute('aria-hidden', 'true');
  cta.href = link?.href || defaults.href;
  content.append(cta);

  const close = el('button', 'scroll-popup-close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close popup');
  const card = el('div', 'scroll-popup-card', picture, content, close);

  // authors edit the popup in place
  if (isAuthorHost) {
    block.replaceChildren(card);
    block.classList.add('is-static');
    return;
  }
  if (!isFirstVisit() || wasShown()) {
    block.replaceChildren();
    block.hidden = true;
    return;
  }

  const dialog = el('dialog', 'scroll-popup-dialog', card);
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.tabIndex = -1;
  // a first-visit popup will open: load its image now so it is ready (it sits in a closed dialog)
  img.loading = 'eager';
  block.replaceChildren(dialog);

  function hide() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    dialog.classList.add('is-closing');
    setTimeout(() => {
      dialog.classList.remove('is-closing');
      dialog.close();
      document.body.style.overflow = '';
    }, 250);
  }

  function onScroll() {
    if (scrollPercent() < threshold || wasShown()) return;
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    markShown();
    dialog.showModal();
    // focus the dialog itself (as live, no button is highlighted); Tab reaches the buttons
    dialog.focus();
    document.body.style.overflow = 'hidden';
    pushEvent('targetImpression', { targetInfo: { targetActivity: 'Scroll popup', targetExperience: title } });
  }

  close.addEventListener('click', () => {
    pushEvent('targetClick', { linkInfo: { linkName: `${title} - Close`, linkPosition: 'Scroll popup' } });
    hide();
  });
  cta.addEventListener('click', () => {
    pushEvent('targetClick', { linkInfo: { linkName: `${title} - ${cta.firstChild.textContent}`, linkPosition: 'Scroll popup' } });
  });
  // Esc closes with the same animation
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    hide();
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
}
