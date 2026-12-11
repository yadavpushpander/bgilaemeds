import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import initSlider from '../../scripts/slider.js';
import { isLoggedIn } from '../../scripts/session.js';
import {
  addAfterSignIn, addToWishlist, confirmRemoval, isInWishlist, productUrl, removeFromWishlist,
} from '../../scripts/wishlist.js';

/*
 * Heart on each plan, as on live: logged out, the plan is remembered and the visitor is sent
 * to sign in (it is added when they return); logged in, it adds the plan, or asks before
 * removing a plan that is already saved.
 */
function addWishlistButton(header, item) {
  const button = document.createElement('button');
  const status = document.createElement('span');
  button.type = 'button';
  button.className = 'cards-plan-wishlist';
  button.setAttribute('aria-label', `Wishlist: ${item.name}`);
  button.innerHTML = `<svg viewBox="0 0 28 26" width="28" height="26" aria-hidden="true">
    <path d="M14 24 3.6 13.6C-2.6 7.4 5.7-1.7 12 4.4l2 2 2-2c6.3-6.1 14.6 3 8.4 9.2L14 24Z"/>
  </svg>`;
  status.setAttribute('role', 'status');
  status.className = 'cards-plan-wishlist-status';
  const update = async () => {
    const active = isLoggedIn() && await isInWishlist(item).catch(() => false);
    button.setAttribute('aria-pressed', String(active));
  };
  button.addEventListener('click', async () => {
    status.textContent = '';
    if (!isLoggedIn()) {
      addAfterSignIn(item);
      return;
    }
    button.disabled = true;
    try {
      if (button.getAttribute('aria-pressed') === 'true') {
        if (!await confirmRemoval()) return;
        await removeFromWishlist(item);
        status.textContent = `${item.name} removed from your wishlist.`;
      } else {
        await addToWishlist(item);
        status.textContent = `${item.name} added to your wishlist.`;
      }
    } catch {
      status.textContent = 'Unable to update your wishlist. Please try again.';
    } finally {
      button.disabled = false;
    }
  });
  document.addEventListener('wishlistchange', update);
  window.addEventListener('storage', update);
  window.addEventListener('pageshow', update);
  update();
  header.append(button, status);
}

/**
 * Plan cards (icon, title, check-list, CTA) in a horizontal slider.
 * A paragraph holding only emphasised text (e.g. "BestSeller") becomes a badge.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-plan-card-image';
      } else if (div.textContent.trim() === '' && !div.querySelector('picture')) {
        div.remove();
      } else {
        div.className = 'cards-plan-card-body';
        div.querySelectorAll(':scope > p').forEach((p) => {
          const only = p.children.length === 1 ? p.firstElementChild : null;
          if (only?.matches('em') && only.textContent.trim()
            && only.textContent.trim() === p.textContent.trim()) {
            p.classList.add('cards-plan-badge');
          }
        });
        div.querySelectorAll(':scope > ul').forEach((list) => list.classList.add('cards-plan-features'));
      }
    });
    const image = li.querySelector('.cards-plan-card-image');
    const heading = li.querySelector('.cards-plan-card-body h3');
    if (heading) {
      const header = document.createElement('div');
      header.className = 'cards-plan-card-header';
      heading.before(header);
      if (image) header.append(image);
      header.append(heading);
      const url = productUrl(li.querySelector('.cards-plan-card-body a[href]')?.getAttribute('href'));
      if (url) {
        addWishlistButton(header, {
          name: heading.textContent.trim(),
          url,
          image: image?.querySelector('img')?.src,
          features: [...li.querySelectorAll('.cards-plan-features li')].map((f) => f.textContent.trim()),
        });
      }
    }
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });
  block.replaceChildren(ul);
  initSlider(block, ul, { label: 'Plans', dots: true });

  const section = block.closest('.section');
  if (section && window.IntersectionObserver) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        section.classList.toggle('in-view', entry.isIntersecting);
      });
    });
    io.observe(section);
  } else if (section) {
    section.classList.add('in-view');
  }
}
