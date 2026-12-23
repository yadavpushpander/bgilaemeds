import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { isHealthPage, trackQuote } from '../../scripts/health-analytics.js';
import submitQuote, { quoteFields } from './mock-quote-api.js';

const termsLabelPattern = /^terms?\s*(?:&|and)\s*conditions?$/i;

function buildQuoteRedirect(configuredUrl, payload) {
  const url = new URL(configuredUrl, window.location.href);
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Invalid quote redirect URL');

  // Temporary query parameter and JSON format until the Angular contract is available.
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  url.searchParams.set('data', btoa(String.fromCharCode(...bytes)));
  return url.href;
}

let privacyPopup;
let popupOpener;

function openPrivacyPopup(content, opener) {
  if (!privacyPopup) {
    privacyPopup = document.createElement('dialog');
    privacyPopup.className = 'hero-product-privacy-popup';
    privacyPopup.setAttribute('aria-label', 'Privacy policy');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'hero-product-privacy-popup-close';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => privacyPopup.close());
    const body = document.createElement('div');
    body.className = 'hero-product-privacy-popup-body';
    body.append(...content.map((node) => node.cloneNode(true)));
    body.querySelectorAll('a[href]').forEach((link) => {
      link.target = '_blank';
      link.rel = 'noopener';
    });
    // a paragraph holding only a link sits on the right, like the live popup
    body.querySelectorAll('p').forEach((p) => {
      const link = p.querySelector(':scope > a:only-child');
      if (link && p.textContent.trim() === link.textContent.trim()) p.classList.add('hero-product-privacy-popup-link');
    });
    privacyPopup.append(close, body);
    // click on the grey backdrop closes it
    privacyPopup.addEventListener('click', (event) => {
      if (event.target === privacyPopup) privacyPopup.close();
    });
    privacyPopup.addEventListener('close', () => popupOpener?.focus());
    document.body.append(privacyPopup);
  }
  popupOpener = opener;
  privacyPopup.showModal();
}

function buildQuoteForm(termsLink, settings) {
  const copy = (key, fallback) => {
    const value = settings.get(`quote-${key}`);
    return typeof value === 'string' && value ? value : fallback;
  };
  const form = document.createElement('form');
  form.className = 'hero-product-quote-form';
  form.setAttribute('aria-label', 'Get Quote');
  form.innerHTML = `
    <label>
      <span></span>
      <input name="name" autocomplete="name" maxlength="80" required>
    </label>
    <label>
      <span></span>
      <input name="mobile" type="tel" inputmode="numeric" autocomplete="tel-national"
        maxlength="10">
    </label>
    <label>
      <span></span>
      <input name="pincode" inputmode="numeric" autocomplete="postal-code"
        maxlength="6" required>
    </label>
    <label class="hero-product-quote-consent">
      <input name="consent" type="checkbox" required>
      <span></span>
    </label>
    <button type="submit"></button>
    <p role="status"></p>`;

  [
    ['name', 'Your Name', 'Name as per PAN card'],
    ['mobile', 'Your Mobile Number (optional)', 'Enter Registered Mobile Number'],
    ['pincode', 'Your Pincode', 'Enter Your Pincode Number'],
  ].forEach(([key, label, placeholder]) => {
    const input = form.elements.namedItem(key);
    input.closest('label').querySelector('span').textContent = copy(`${key}-label`, label);
    input.placeholder = copy(`${key}-placeholder`, placeholder);
  });

  [
    ['name', 'Please enter your name.'],
    ['pincode', 'Please enter your PIN code.'],
  ].forEach(([key, fallback]) => {
    const input = form.elements.namedItem(key);
    const message = document.createElement('small');
    message.className = 'hero-product-required-message';
    message.id = `quote-${key}-${crypto.randomUUID()}`;
    message.textContent = copy(`${key}-required-message`, fallback);
    message.hidden = true;
    input.after(message);
    input.addEventListener('invalid', (event) => {
      if (input.value.trim()) return;
      event.preventDefault();
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', message.id);
      message.hidden = false;
      if (form.querySelector('input:invalid') === input) input.focus();
    });
    input.addEventListener('input', () => {
      if (input.value.trim()) {
        message.hidden = true;
        input.removeAttribute('aria-describedby');
        input.removeAttribute('aria-invalid');
      }
    });
  });

  // Keep the browser from showing a second error over the first inline message.
  form.addEventListener('invalid', (event) => {
    if (form.querySelector('input:invalid')?.getAttribute('aria-invalid') === 'true') {
      event.preventDefault();
    }
  }, true);

  const consent = form.querySelector('.hero-product-quote-consent');
  const consentLabel = copy('consent-label', 'I consent to sharing my details to get a quote.');
  consent.querySelector('span').textContent = consentLabel;
  const button = form.querySelector('button');
  button.textContent = copy('submit-label', 'Submit');
  const status = form.querySelector('[role="status"]');
  // consent text opens the privacy policy popup (authored rich text), same as the live site
  const popupContent = settings.get('quote-privacy-popup');
  if (Array.isArray(popupContent)) {
    const consentRow = document.createElement('div');
    consentRow.className = consent.className;
    const checkbox = consent.querySelector('input');
    checkbox.setAttribute('aria-label', consentLabel);
    const opener = document.createElement('button');
    opener.type = 'button';
    opener.className = 'hero-product-quote-consent-text';
    opener.textContent = consentLabel;
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.addEventListener('click', () => openPrivacyPopup(popupContent, opener));
    consentRow.append(checkbox, opener);
    consent.replaceWith(consentRow);
  }
  const termsLabel = copy('terms-label', termsLink?.textContent.trim());
  if (termsLink && termsLabel) {
    termsLink.textContent = termsLabel;
    termsLink.classList.add('hero-product-quote-terms');
    const consentRow = form.querySelector('.hero-product-quote-consent');
    if (termsLabelPattern.test(consentLabel) || consentLabel === termsLink.textContent) {
      consentRow.querySelector('input').setAttribute('aria-label', consentLabel);
      consentRow.querySelector(':scope > span')?.replaceWith(termsLink);
    } else {
      // below the consent checkbox, same as the live site
      consentRow.after(termsLink);
    }
  }

  // block disallowed characters as they are typed or pasted (QA: no special characters)
  const disallowed = { name: '[^\\p{L}\\p{M} ]', mobile: '\\D', pincode: '\\D' };
  form.addEventListener('input', ({ target }) => {
    if (disallowed[target.name]) {
      const strip = new RegExp(disallowed[target.name], 'gu');
      const { value, selectionStart } = target;
      const clean = value.replace(strip, '');
      if (clean !== value) {
        const pos = value.slice(0, selectionStart).replace(strip, '').length;
        target.value = clean;
        target.setSelectionRange(pos, pos);
      }
    }
    target.setCustomValidity('');
    status.textContent = '';
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const payload = Object.fromEntries(Object.keys(quoteFields).map((key) => (
      [key, form.elements.namedItem(key).value.trim()]
    )));
    payload.consent = form.elements.namedItem('consent').checked;
    Object.entries(quoteFields).forEach(([key, { pattern, error }]) => {
      form.elements.namedItem(key).setCustomValidity(pattern.test(payload[key]) ? '' : error);
    });
    if (!form.reportValidity()) return;
    if (!payload.mobile) delete payload.mobile;

    button.disabled = true;
    status.textContent = '';
    try {
      const response = await submitQuote(payload);
      if (!response.ok) throw new Error('Quote submission rejected');
      const redirect = settings.get('quote-redirect-url');
      if (isHealthPage()) {
        const result = await response.json().catch(() => null);
        trackQuote({
          encryptedMobileNumber: result?.encryptedMobileNumber,
          referenceId: result?.referenceId,
          pincode: payload.pincode,
          consent: payload.consent,
          redirect,
        });
      }
      if (redirect) {
        window.location.assign(buildQuoteRedirect(redirect, payload));
      } else {
        form.reset();
        status.textContent = copy('success-message', 'Test submission received.');
      }
    } catch {
      status.textContent = copy('error-message', 'Unable to submit your details. Please try again.');
    } finally {
      button.disabled = false;
    }
  });

  return form;
}

function detachLink(link) {
  const paragraph = link.closest('p');
  if (paragraph?.textContent.trim() === link.textContent.trim() && !paragraph.querySelector('img')) {
    paragraph.remove();
  } else {
    link.remove();
  }
}

/**
 * Product hero: an illustration row and a content row (eyebrow, H1, CTA).
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const settings = new Map();
  let quoteLink;
  [...block.children].forEach((row) => {
    const [keyCell, valueCell] = row.children;
    if (row.children.length === 2) {
      const key = keyCell.textContent.trim();
      if (key.startsWith('quote-')) {
        const href = ['quote-redirect-url', 'quote-terms-url'].includes(key)
          && valueCell.querySelector('a[href]:not([href=""])')?.href;
        settings.set(key, href || valueCell.textContent.trim());
        if (key === 'quote-privacy-popup' && valueCell.textContent.trim()) {
          settings.set(key, [...valueCell.childNodes]);
        }
        row.remove();
        return;
      }
      if (['key-value', 'imageAlt', 'quoteLinkText'].includes(key)) {
        row.remove();
        return;
      }
      if (key === 'quoteLink') quoteLink = valueCell.querySelector('a[href]');
      if (['image', 'text', 'quoteLink'].includes(key)) keyCell.remove();
    } else {
      const links = row.querySelectorAll('a[href]');
      const [link] = links;
      // Unkeyed markup renders the dedicated link as a standalone row.
      if (links.length === 1 && row.textContent.trim() === link.textContent.trim()
        && !row.querySelector('picture, h1, h2, h3, h4, h5, h6')
        && !termsLabelPattern.test(link.textContent.trim())) {
        quoteLink = link;
      }
    }
    const hasPicture = !!row.querySelector('picture');
    const hasText = row.textContent.trim() !== '';
    if (hasPicture && !hasText) {
      row.className = 'hero-product-image';
      return;
    }
    row.className = 'hero-product-content';
    const heading = row.querySelector('h1, h2, h3, h4, h5, h6');
    const eyebrow = heading?.previousElementSibling;
    if (eyebrow && eyebrow.tagName === 'P' && !eyebrow.querySelector('a, picture')) {
      eyebrow.classList.add('hero-product-eyebrow');
    }
  });

  const contentRows = [...block.querySelectorAll(':scope > .hero-product-content')];
  const links = contentRows.flatMap((row) => [...row.querySelectorAll('a[href]')]);
  const termsLink = links.find((link) => link !== quoteLink
    && termsLabelPattern.test(link.textContent.trim()));
  if (termsLink) detachLink(termsLink);
  links.filter((link) => link !== quoteLink && /^get\s+quote$/i.test(link.textContent.trim()))
    .forEach(detachLink);
  if (quoteLink?.getAttribute('href').trim()) {
    const cta = quoteLink.closest('p') || quoteLink;
    cta.classList.add('hero-product-quote-cta');
  } else {
    const termsUrl = settings.get('quote-terms-url');
    const configuredTermsLink = document.createElement('a');
    if (termsUrl) configuredTermsLink.href = termsUrl;
    const form = buildQuoteForm(
      ['https:', 'http:'].includes(configuredTermsLink.protocol) ? configuredTermsLink : termsLink,
      settings,
    );
    const content = contentRows.find((row) => row.querySelector('h1, h2, h3, h4, h5, h6'))
      || contentRows[0];
    if (content?.firstElementChild) content.firstElementChild.append(form);
    else block.prepend(form);
  }

  const wrapper = block.parentElement;
  const section = wrapper?.parentElement;
  if (section?.matches('.blue-gradient.split')
    && wrapper.nextElementSibling?.matches('.accordion-features-wrapper')) {
    const background = wrapper.previousElementSibling;
    if (background?.matches('.default-content-wrapper') && background.textContent.trim()) {
      background.classList.add('hero-product-background');
    }
  }

  block.querySelectorAll('.hero-product-image picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, true, [{ media: '(min-width: 900px)', width: '1200' }, { width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  const images = block.querySelectorAll('.hero-product-image');
  if (images.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        target.classList.toggle('in-view', isIntersecting);
      });
    });
    images.forEach((image) => observer.observe(image));
  }
}
