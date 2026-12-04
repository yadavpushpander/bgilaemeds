/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for bajajgeneralinsurance.com (AEM 6 source).
 * Removes non-authorable chrome: global header/footer experience fragments,
 * bottom marquee, chatbot, cookie banner, popups/modals, wishlist overlays,
 * slick carousel clones/controls, tracking iframes/pixels, link/script/style
 * elements and hidden inputs.
 */

// Removed before parsers run (would otherwise affect block matching / duplicate content)
const BEFORE_SELECTORS = [
  // global header (experience fragment wrapper + header element)
  '.experiencefragment:has(header.mainHeader)',
  '.header.aem-GridColumn',
  'header.mainHeader',
  '#toast',
  '#errortoast',
  // cookie banner
  '#gotrust-cookie-banner',
  // language switch popup, loaders
  '.popupSec',
  '.changeLangPopup',
  '.round-loader',
  // popups / modals (video popups etc.)
  '.popup-main-bg',
  // language toggle (EN / Hindi) in the Insurance Samjho video section
  '.videoLayout .toggle-container',
  // wishlist cart overlay
  '.wishlist_cart',
  '.closecart_popup',
  // slick carousel clones and controls
  '.slick-cloned',
  '.slick-dots',
  '.slick-arrow',
  '.slick-prev',
  '.slick-next',
  // sticky Get Quote bar (mobile/desktop variants)
  '.sticky-quote',
  '.stickyQuote',
  '.sticky-footer',
  '.stickyFooter',
  '.sticky-cta',
  '.mobile-sticky',
  // bottom marquee
  '.bottomMarquee',
  '.scrolling-text-container',
  // chatbot
  '.chatBot',
  '.chatboing',
  '#ymIframe',
  '#ymPluginDivContainerInitial',
  '[id^="ymDiv"]',
  'img[src*="yellowmessenger.com"]',
  // footer
  '.experiencefragment:has(footer.footerbody)',
  '.footer.aem-GridColumn',
  'footer.footerbody',
  // tracking iframes / pixels
  'iframe.aamIframeLoaded',
  'iframe[src*="demdex.net"]',
  'iframe[src*="doubleclick.net"]',
  'iframe[src*="facebook.com/tr"]',
  'iframe:not([src])',
  'img[src*="facebook.com/tr"]',
  'img[width="1"][height="1"]',
  'img[src*="siteplug.com"]',
  // hidden inputs
  'input[type="hidden"]',
];

// Final cleanup after parsers
const AFTER_SELECTORS = [
  'header',
  'footer',
  'nav',
  'script',
  'style',
  'noscript',
  'link',
  'iframe:not([src*="youtube"]):not([src*="vimeo"])',
  'input[type="hidden"]',
];

const TRACKING_ATTRS = [
  'onclick',
  'data-sly-test',
  'data-sly-include',
  'data-cmp-link-accessibility-text',
  'data-cmp-link-accessibility-enabled',
  'data-cmp-data-layer-name',
  'data-cmp-data-layer',
];

function removeComments(root) {
  const doc = root.ownerDocument || root;
  const walker = doc.createTreeWalker(root, 128 /* NodeFilter.SHOW_COMMENT */);
  const comments = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  comments.forEach((c) => c.remove());
}

// og:image / twitter:image pointing at a page (e.g. the site root) rather than an image file
function removeInvalidShareImages(doc) {
  if (!doc || !doc.querySelectorAll) return;
  doc.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"], meta[property="twitter:image"]').forEach((m) => {
    const content = (m.getAttribute('content') || '').trim();
    let pathname = content;
    try { pathname = new URL(content, 'https://www.bajajgeneralinsurance.com').pathname; } catch (e) { /* keep raw */ }
    if (!content || !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(pathname)) m.remove();
  });
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    removeInvalidShareImages(payload && payload.document);
    WebImporter.DOMUtils.remove(element, BEFORE_SELECTORS);
    WebImporter.DOMUtils.remove(element, ['script', 'style', 'noscript', 'link']);
    // tracking-pixel comments (e.g. Meta Pixel) - safe here, parsers have not written field hints yet
    removeComments(element);
  }

  if (hookName === 'afterTransform') {
    WebImporter.DOMUtils.remove(element, AFTER_SELECTORS);
    element.querySelectorAll('*').forEach((el) => {
      TRACKING_ATTRS.forEach((attr) => el.removeAttribute(attr));
      [...el.attributes].forEach((a) => {
        if (/^data-(track|gtm|analytics|layer)/i.test(a.name)) el.removeAttribute(a.name);
      });
    });
  }
}
