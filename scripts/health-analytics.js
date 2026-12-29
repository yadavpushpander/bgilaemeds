import { getMetadata } from './aem.js';
import { getSession } from './session.js';

const page = 'health-insurance-plans-new';
const types = 'What are the Types of Health Insurance?';
const guide = 'How to Buy, Claim and Renew Health Insurance';
const plans = 'Comprehensive Health Insurance';
const inclusions = 'Inclusions and Exclusions of Health Insurance Plan';
const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
// lowercase copy, for comparing only: reported values keep their casing
const normalize = (value) => clean(value).toLowerCase();
const text = (el) => clean(el?.textContent);
const label = (el) => text(el) || clean(el?.getAttribute('aria-label') || el?.querySelector('img')?.alt);
// Copy whose authored casing or punctuation differs from the tagging spec.
const specCopy = [
  'What are the Top Benefits of Buying Health Insurance Plans?',
  'What are the Key Factors to Consider Before Buying a Health Insurance Plan',
  'Family Health Insurance Plans',
  'Maternity Plans',
  'Health Insurance Claim',
];
const comparable = (value) => normalize(value).replace(/[?.]$/, '');
const toSpec = (value) => specCopy.find((copy) => comparable(copy) === comparable(value)) || value;
// Footer titles are authored in capitals; the spec reports "Health Insurance".
const titleCase = (value) => (value !== value.toUpperCase() ? value
  : value.replace(/[A-Z]+/g, (word) => (word === 'MSME' ? word : word[0] + word.slice(1).toLowerCase())));
const fields = { name: 'Your Name', mobile: 'Your Mobile Number', pincode: 'Your Pincode' };

function logEvent(event, details) {
  const safe = { ...details };
  if (details.userInfo) safe.userInfo = { status: details.userInfo.status };
  if (details.linkInfo) {
    const { linkName, linkType, linkPosition } = details.linkInfo;
    safe.linkInfo = { linkName, linkType, linkPosition };
  }
  delete safe.dynamicFields;
  // eslint-disable-next-line no-console
  console.log('[Health Analytics]', event, safe);
}

// Values use the casing of the tagging spec, or of the authored copy where the spec is dynamic.
function push(event, eventPosition, details = {}) {
  const session = getSession();
  const user = session?.userDetails?.userDetails || session?.userDetails || {};
  const payload = {
    event,
    eventInfo: { eventName: event, ...(eventPosition && { eventPosition }) },
    pageInfo: {
      pageName: page, language: 'English', siteSection: page, siteSubsection: page,
    },
    userInfo: {
      status: session ? 'logged in' : 'guest',
      id: session?.userId || '',
      loginMethod: clean(user.loginMethod),
      profileCompletion: clean(user.profileCompletion),
      category: clean(user.category || user.userSegment),
    },
    productInfo: {
      product: 'Health Buy Insurance',
      productId: getMetadata('product-id'),
      productName: clean(getMetadata('product-name')),
    },
    ...details,
  };
  window.adobeDataLayer.push(payload);
  logEvent(event, payload);
}

// Buttons and tabs have no destination: report the page they act on, without its query string.
const pageUrl = () => window.location.origin + window.location.pathname;

function trackLink(el, eventPosition, linkPosition = eventPosition, linkName = label(el), event = 'linkClicked', details = {}) {
  if (!linkName) return;
  push(event, eventPosition, {
    linkInfo: {
      linkName, linkType: 'button', linkPosition, linkhref: el.href || pageUrl(),
    },
    ...details,
  });
}

function trackFooter(el) {
  const group = el.closest('.footer-products-group');
  const logo = el.closest('.footer-brand');
  const social = el.closest('.footer-social');
  let position = 'Link Part Menu';
  if (logo) position = 'Footer';
  if (social) position = 'Follow us on';
  if (group) position = `Footer:${titleCase(text(group.querySelector('.footer-products-title')))}`;
  let name = label(el);
  if (logo) name = 'Logo';
  else if (el.matches('.footer-products-title')) name = titleCase(name);
  trackLink(el, 'Footer', position, name, 'footerClick');
}

// Read authored copy at click time. A nested list item belongs to its outer card.
function trackContentLink(el, section, name) {
  const card = el.closest('.cards-numbered-card-body, .cards-list-cards > li');
  const cardTitle = text(card?.querySelector('.cards-list-title, h3, h4'));
  const headings = [...section.querySelectorAll('h2')];
  const heading = text(headings.reverse().find((node) => (
    node.contains(el) || node.compareDocumentPosition(el) === Node.DOCUMENT_POSITION_FOLLOWING
  ))) || text(section.querySelector('h3')) || cardTitle;
  if (heading) trackLink(el, toSpec(heading), cardTitle || toSpec(heading), toSpec(name));
}

function trackClick({ target }) {
  const el = target.closest('a[href], button, summary');
  if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
  if (el.closest('footer')) {
    if (el.matches('a, .footer-products-title')) trackFooter(el);
    return;
  }
  const section = el.closest('main .section');
  if (!section) return;
  const heading = normalize((section.querySelector('h2') || section.querySelector('h3'))?.textContent);
  const linkName = label(el).replace(/[.]$/, '');
  const name = normalize(linkName);
  const card = el.closest('li, td, th');
  const title = text(card?.querySelector('h3, h4') || card?.querySelector('strong'));
  const tab = el.matches('[role="tab"]');
  const scope = el.closest('.tabs-video-lang, .tabs-guide, .tabs-faq, .tabs-tools') || section;
  const selected = text(scope.querySelector('[role="tab"][aria-selected="true"]'));
  const position = (group) => (tab || !selected ? group : `${group}:${selected}`);

  if (el.closest('.hero-product-quote-cta')) {
    trackLink(el, 'Health Insurance', 'Health Insurance', 'Get Quote', 'getQuote');
  } else if (el.closest('.product-card-carousel') || heading.includes('types of health insurance')) {
    if (el.matches('.slider-prev, .slider-next')) {
      trackLink(el, types, types, el.matches('.slider-next') ? 'Swipe Right' : 'Swipe Left');
    } else if (['view plans', 'know more'].includes(name)) trackLink(el, types, title || types, linkName);
  } else if (el.matches('.cards-plan-wishlist')) {
    if (el.getAttribute('aria-pressed') !== 'true') {
      trackLink({ href: card?.querySelector('a[href]')?.href }, plans, title, 'Wishlist Add', 'wishlistAdd');
    }
  } else if (el.closest('.cards-plan') && name === 'know more') {
    trackLink(el, heading.includes('accident') ? 'Top Personal Accident Plans' : plans, title, linkName);
  } else if (name === 'buy now' && (el.closest('.table-bordered') || heading.includes('compare'))) {
    const row = el.closest('tr');
    const column = row?.closest('table')?.rows[0]?.cells[card?.cellIndex];
    const plan = title || (column !== card && text(column)) || text(row?.cells[0]);
    trackLink(el, 'Compare Top Bajaj General Health Insurance Onlines Plans for Your Needs', plan || undefined, linkName);
  } else if (el.matches('.tabs-guide-video-link, .tabs-video-item-link')) {
    const group = el.matches('.tabs-guide-video-link') ? guide : 'Insurance Samjho';
    const caption = card?.querySelector('.tabs-video-item-text p:not(:has(.tabs-video-item-link))');
    const poster = el.closest('.tabs-guide-media, li')?.querySelector('img');
    const linkText = linkName.replace(/^(play|watch) video(: |$)/i, '');
    const videoName = text(caption) || linkText || clean(poster?.alt) || linkName;
    trackLink(el, group, position(group), videoName, 'videoInitiated', {
      videoInfo: { videoName, videoAction: 'Initiated' },
    });
  } else if (tab && (el.closest('.coverage-grid') || /covered|inclusions|exclusions/.test(name))) {
    trackLink(el, inclusions, inclusions, linkName);
  } else if (el.closest('.tabs-guide') && (tab || /^(buy|renew|claim|port) now$/.test(name))) {
    trackLink(el, 'Step-by-Step Guide', position(guide), linkName);
  } else if (el.closest('.tabs-faq') && (tab || el.matches('.tabs-faq-question'))) {
    trackLink(el, 'FAQs', position('FAQs'));
  } else if (name === 'get secure') {
    trackLink(el, 'Frequently Bought Together', title, 'Get Secure');
  } else if (el.closest('.columns-promo-store, .columns-promo-badges')) {
    trackLink(
      el,
      'Effortlessly Manage Insurance at Your Fingertips',
      'Download the Bajaj General App Now!',
      /apple|app store/.test(name + el.href) ? 'App Store' : 'Google Play',
    );
  } else if (section.querySelector('.tabs-video') && (tab || name === 'view all')) {
    trackLink(el, 'Insurance Samjho');
  } else if (heading.includes('download policy') || section.querySelector('#download-policy-document')) {
    if (el.matches('.cards-icon-link a') || name === 'download') trackLink(el, 'Download Policy Document');
  } else if (el.closest('.cards-icon-link, .cards-icon-link-tabs, .tabs-tools') && (tab || el.matches('a'))) {
    const group = heading.includes('quick link') || el.closest('.cards-icon-link, .cards-icon-link-tabs') ? 'Quick Links' : 'Tools';
    trackLink(el, group, position(group));
  } else if (heading.includes('award') && el.closest('.cards-image') && el.matches('a')) {
    trackLink(el, 'Awards & Recognition', undefined, title || linkName);
  } else if (heading.includes('popular search') && el.matches('a')) {
    trackLink(el, 'Popular Searches');
  } else if (el.matches('a[href]')
    && el.closest('.cards-numbered, .cards-list, .columns, .columns-promo, .columns-text-image, .default-content-wrapper')) {
    trackContentLink(el, section, linkName);
  }
}

export function trackQuote(detail) {
  const {
    encryptedMobileNumber, referenceId, pincode, consent, redirect,
  } = detail;
  trackLink({ href: redirect || '' }, 'Health Insurance', 'Health Insurance', 'Submit', 'submit', {
    dynamicFields: {
      mobileNumber: encryptedMobileNumber || '',
      referenceId: referenceId || '',
      pincode,
      privacyPolicy: consent ? 'checked' : 'unchecked',
    },
  });
}

// Compare actual offsets so taps, vertical gestures and autoplay aren't counted as swipes.
function trackSwipes() {
  let start;
  const begin = ({ target }) => {
    const track = target.closest('.product-card-carousel .slider-track');
    start = track && { track, left: track.scrollLeft };
  };
  const end = () => {
    if (!start) return;
    const { track, left } = start;
    start = null;
    const distance = track.scrollLeft - left;
    if (Math.abs(distance) >= 24) {
      trackLink(track, types, types, distance > 0 ? 'Swipe Left' : 'Swipe Right');
    }
  };
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') begin(e);
  });
  document.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') end();
  });
  document.addEventListener('touchstart', begin, { passive: true });
  document.addEventListener('touchend', end, { passive: true });
}

export function initHealthAnalytics() {
  window.adobeDataLayer ||= [];
  const layer = window.adobeDataLayer;
  if (layer.some((entry) => entry?.event === 'pageLoad')) return;
  if (!layer.some((entry) => entry?.event === 'allPageView')) {
    const view = { event: 'allPageView' };
    layer.push(view);
    logEvent(view.event, view);
  }
  push('pageLoad');
  document.addEventListener('click', trackClick, true);
  document.addEventListener('focusin', ({ target }) => {
    if (!target.matches('.hero-product-quote-form input') || !Object.hasOwn(fields, target.name)) return;
    push('formfieldInteraction', '', {
      formInfo: { formName: 'Health Insurance Plans', fieldName: fields[target.name] },
    });
  });
  trackSwipes();
}
