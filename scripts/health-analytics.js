import { getMetadata } from './aem.js';
import { getSession } from './session.js';

const page = 'health-insurance-plans-new';
const types = 'what are the types of health insurance?';
const guide = 'how to buy, claim and renew health insurance';
const plans = 'comprehensive health insurance';
const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
const text = (el) => normalize(el?.textContent);
const label = (el) => text(el) || normalize(el?.getAttribute('aria-label') || el?.querySelector('img')?.alt);
const fields = { name: 'your name', mobile: 'your mobile number', pincode: 'your pincode' };

const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);

export function isHealthPage() {
  const { pathname } = window.location;
  const path = pathname.replace(/(?:[.]html)?[/]?$/i, '');
  return path.endsWith(`/${page}`)
    || (isLocal && path === '/health-insurance-plans/comprehensive-health-insurance');
}

function logEvent(event, details) {
  if (!isLocal) return;
  // eslint-disable-next-line no-console
  console.log('[Health Analytics]', event, details);
}

// Preserve Adobe event casing and opaque identifiers. Only descriptive values are lowercased.
function push(event, eventPosition, details = {}) {
  const session = getSession();
  const user = session?.userDetails?.userDetails || session?.userDetails || {};
  const payload = {
    event,
    eventInfo: { eventName: event, ...(eventPosition && { eventPosition }) },
    pageInfo: {
      pageName: page, language: 'english', siteSection: page, siteSubsection: page,
    },
    userInfo: {
      status: session ? 'logged in' : 'guest',
      id: session?.userId || '',
      loginMethod: normalize(user.loginMethod),
      profileCompletion: normalize(user.profileCompletion),
      category: normalize(user.category || user.userSegment),
    },
    productInfo: {
      product: 'health buy insurance',
      productId: getMetadata('product-id'),
      productName: normalize(getMetadata('product-name')),
    },
    ...details,
  };
  window.adobeDataLayer.push(payload);
  // Keep quote details out of the console.
  if (event === 'submit') logEvent(event, payload.linkInfo);
  else logEvent(event, payload);
}

function trackLink(el, eventPosition, linkPosition = eventPosition, linkName = label(el), event = 'linkClicked', details = {}) {
  if (!linkName) return;
  push(event, eventPosition, {
    linkInfo: {
      linkName, linkType: 'button', linkPosition, linkhref: el.href || '',
    },
    ...details,
  });
}

function trackFooter(el) {
  const group = el.closest('.footer-products-group');
  const logo = el.closest('.footer-brand');
  const social = el.closest('.footer-social');
  let position = 'link part menu';
  if (logo) position = 'footer';
  if (social) position = 'follow us on';
  if (group) position = `footer:${text(group.querySelector('.footer-products-title'))}`;
  trackLink(el, 'footer', position, logo ? 'logo' : label(el), 'footerClick');
}

const ctas = new Map([
  ['family health insurance plans', ['what are the top benefits of buying health insurance plans?', 'family protection']],
  ['maternity plans', ['what are the top benefits of buying health insurance plans?', 'maternity add-ons']],
  ['calculate premium', ['know your health insurance premium in just 2 minutes']],
  ['individual health plan', ['what are the key factors to consider before buying a health insurance plan', 'personal health related factors']],
  ['health insurance portability', ['what is health insurance portability?']],
  ['health insurance claim', ['what are the documents required for health insurance claim reimbursement?']],
]);

function trackClick({ target }) {
  const el = target.closest('a[href], button, summary');
  if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
  if (el.closest('footer')) {
    if (el.matches('a, .footer-products-title')) trackFooter(el);
    return;
  }
  const section = el.closest('main .section');
  if (!section) return;
  const heading = text(section.querySelector('h2') || section.querySelector('h3'));
  const name = label(el).replace(/[.]$/, '');
  const card = el.closest('li, td, th');
  const title = text(card?.querySelector('h3, h4') || card?.querySelector('strong'));
  const tab = el.matches('[role="tab"]');
  const scope = el.closest('.tabs-video-lang, .tabs-guide, .tabs-faq, .tabs-tools') || section;
  const selected = text(scope.querySelector('[role="tab"][aria-selected="true"]'));
  const position = (group) => (tab || !selected ? group : `${group}:${selected}`);

  if (el.closest('.product-card-carousel') || heading.includes('types of health insurance')) {
    if (el.matches('.slider-prev, .slider-next')) {
      trackLink(el, types, types, el.matches('.slider-next') ? 'swipe right' : 'swipe left');
    } else if (['view plans', 'know more'].includes(name)) trackLink(el, types, title || types);
  } else if (el.matches('.cards-plan-wishlist')) {
    if (el.getAttribute('aria-pressed') !== 'true') trackLink(el, plans, title, 'wishlist add', 'wishlistAdd');
  } else if (el.closest('.cards-plan') && name === 'know more') {
    trackLink(el, heading.includes('accident') ? 'top personal accident plans' : plans, title);
  } else if (name === 'buy now' && (el.closest('.table-bordered') || heading.includes('compare'))) {
    const row = el.closest('tr');
    const column = row?.closest('table')?.rows[0]?.cells[card?.cellIndex];
    const plan = title || (column !== card && text(column)) || text(row?.cells[0]) || heading;
    trackLink(el, 'compare top bajaj general health insurance onlines plans for your needs', plan);
  } else if (el.matches('.tabs-guide-video-link, .tabs-video-item-link')) {
    const group = el.matches('.tabs-guide-video-link') ? guide : 'insurance samjho';
    const caption = card?.querySelector('.tabs-video-item-text p:not(:has(.tabs-video-item-link))');
    const poster = el.closest('.tabs-guide-media, li')?.querySelector('img');
    const videoName = text(caption) || normalize(poster?.alt) || name.replace(/^play video: /, '');
    trackLink(el, group, position(group), videoName, 'videoInitiated', {
      videoInfo: { videoName, videoAction: 'initiated' },
    });
  } else if (tab && (el.closest('.coverage-grid') || /covered|inclusions|exclusions/.test(name))) {
    trackLink(el, 'inclusions and exclusions of health insurance plan');
  } else if (el.closest('.tabs-guide') && (tab || /^(buy|renew|claim|port) now$/.test(name))) {
    trackLink(el, 'step-by-step guide', position(guide));
  } else if (el.closest('.tabs-faq') && (tab || el.matches('.tabs-faq-question'))) {
    trackLink(el, 'faqs', position('faqs'));
  } else if (name === 'get secure') {
    trackLink(el, 'frequently bought together', title);
  } else if (el.closest('.columns-promo-store, .columns-promo-badges')) {
    trackLink(
      el,
      'effortlessly manage insurance at your fingertips',
      'download the bajaj general app now!',
      /apple|app store/.test(name + el.href) ? 'app store' : 'google play',
    );
  } else if (section.querySelector('.tabs-video') && (tab || name === 'view all')) {
    trackLink(el, 'insurance samjho');
  } else if (heading.includes('download policy') || section.querySelector('#download-policy-document')) {
    if (el.matches('.cards-icon-link a') || name === 'download') trackLink(el, 'download policy document');
  } else if (el.closest('.cards-icon-link, .cards-icon-link-tabs, .tabs-tools') && (tab || el.matches('a'))) {
    const group = heading.includes('quick link') || el.closest('.cards-icon-link, .cards-icon-link-tabs') ? 'quick links' : 'tools';
    trackLink(el, group, position(group));
  } else if (heading.includes('award') && el.closest('.cards-image') && el.matches('a')) {
    trackLink(el, 'awards & recognition', undefined, title || name);
  } else if (heading.includes('popular search') && el.matches('a')) {
    trackLink(el, 'popular searches');
  } else if (ctas.has(name)) {
    const [group, linkPosition] = ctas.get(name);
    trackLink(el, group, linkPosition, name);
  }
}

export function trackQuote(detail) {
  const {
    encryptedMobileNumber, referenceId, pincode, consent, redirect,
  } = detail;
  trackLink({ href: redirect || '' }, 'health insurance', 'health insurance', 'submit', 'submit', {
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
      trackLink(track, types, types, distance > 0 ? 'swipe left' : 'swipe right');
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
      formInfo: { formName: 'health insurance plans', fieldName: fields[target.name] },
    });
  });
  trackSwipes();
}
