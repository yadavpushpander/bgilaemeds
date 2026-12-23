import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
} from './aem.js';
// login session: sign-in return, and guests on cart / dashboard pages sign in first
import { getApiAccess } from './session.js';
// marks a visitor's first visit (sticky quote bar and scroll popup show only then)
import './first-visit.js';
// Initialize VAPT globals from page metadata before decorating blocks.
import './site-config.js';
import { addPageSchema, addPlanListSchema } from './schema.js';
import { initHealthAnalytics, isHealthPage } from './health-analytics.js';
import applySeoMeta from './seo-meta.js';

/**
 * Moves all the attributes from a given elmenet to another given element.
 * @param {Element} from the element to copy attributes from
 * @param {Element} to the element to copy attributes to
 */
export function moveAttributes(from, to, attributes) {
  if (!attributes) {
    // eslint-disable-next-line no-param-reassign
    attributes = [...from.attributes].map(({ nodeName }) => nodeName);
  }
  attributes.forEach((attr) => {
    const value = from.getAttribute(attr);
    if (value) {
      to?.setAttribute(attr, value);
      from.removeAttribute(attr);
    }
  });
}

/**
 * Move instrumentation attributes from a given element to another given element.
 * @param {Element} from the element to copy attributes from
 * @param {Element} to the element to copy attributes to
 */
export function moveInstrumentation(from, to) {
  moveAttributes(
    from,
    to,
    [...from.attributes]
      .map(({ nodeName }) => nodeName)
      .filter((attr) => attr.startsWith('data-aue-') || attr.startsWith('data-richtext-')),
  );
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks() {
  try {
    // TODO: add auto block, if needed
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
export function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization; plain standalone links become CTA links
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) {
      if (a.parentElement === p && p.children.length === 1) a.classList.add('cta-link');
      return;
    }

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  addPageSchema();
  applySeoMeta();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
/**
 * Accessibility: generic link texts ("Know More", "View Plans", ...) repeat across cards,
 * so screen readers cannot tell them apart. Add the card (or section) heading to the
 * accessible name, keeping the visible text first (WCAG 2.4.4 / 2.5.3).
 * @param {Element} main the main element
 */
function nameGenericLinks(main) {
  const generic = /^(know more|view plans?|view all|get secure|read more|learn more|buy now|click here|explore)$/i;
  main.querySelectorAll('a[href]').forEach((link) => {
    const text = link.textContent.replace(/\s+/g, ' ').trim();
    if (!generic.test(text) || link.hasAttribute('aria-label') || link.closest('[aria-hidden="true"]')) return;
    const card = link.closest('li, .section');
    const heading = card?.querySelector('h2, h3, h4, h5, h6');
    const title = heading?.textContent.replace(/\s+/g, ' ').trim();
    if (title && !title.toLowerCase().includes(text.toLowerCase())) link.setAttribute('aria-label', `${text}: ${title}`);
  });
}

async function loadLazy(doc) {
  loadHeader(doc.querySelector('header'));

  const main = doc.querySelector('main');
  await loadSections(main);
  addPlanListSchema();
  nameGenericLinks(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();

  // Initialize the data layer and cookie consent during page startup.
  import('./martech.js').then(({ initDataLayer, loadConsent, loadNewRelic }) => {
    initDataLayer();
    loadConsent();
    loadNewRelic();
  });
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  // eslint-disable-next-line import/no-cycle
  window.setTimeout(() => import('./delayed.js'), 3000);
  // load anything that can be postponed to the latest here
}

function loadAnalyticsOnInteraction() {
  const controller = new AbortController();
  const load = (event) => {
    if (!event.isTrusted) return;
    controller.abort();
    import('./martech.js').then(({ loadLaunch }) => loadLaunch());
  };
  // Listen for scroll input so restoring the scroll position or following a hash
  // on startup does not trigger Launch.
  ['wheel', 'touchmove', 'click', 'keydown'].forEach((type) => {
    window.addEventListener(type, load, {
      capture: true,
      passive: true,
      signal: controller.signal,
    });
  });
}

async function loadPage() {
  // Start configuration and token retrieval without blocking rendering.
  getApiAccess().catch(() => {}); // Wishlist retries if startup fails.
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

if (isHealthPage()) {
  initHealthAnalytics();
  import('./martech.js').then(({ loadLaunch }) => loadLaunch());
} else {
  loadAnalyticsOnInteraction();
}
loadPage();
