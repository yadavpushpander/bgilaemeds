import {
  getUserId, getWishlist, productUrl, toggleWishlist,
} from '../../scripts/wishlist.js';

export default function bindWishlist(trigger, popup, tools, state, loginUrl) {
  const heading = document.createElement('p');
  heading.className = 'nav-wishlist-title';
  heading.textContent = 'Your wishlist';
  heading.tabIndex = -1;
  const content = document.createElement('div');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  popup.append(heading, content, status);

  function render() {
    content.replaceChildren();
    status.textContent = '';
    if (!getUserId()) {
      const prompt = document.createElement('p');
      prompt.textContent = 'Log in to save and view plans in your wishlist.';
      const login = document.createElement(loginUrl ? 'a' : 'button');
      login.className = 'nav-card-button';
      login.textContent = 'Log in';
      if (loginUrl) {
        login.href = loginUrl;
      } else {
        login.type = 'button';
        login.addEventListener('click', () => {
          const profile = tools.querySelector('[data-login-tool]');
          if (profile) {
            profile.click();
            profile.focus();
          } else {
            status.textContent = 'Login is currently unavailable.';
          }
        });
      }
      content.append(prompt, login);
      return;
    }

    const items = getWishlist();
    if (!items.length) {
      status.textContent = 'Your wishlist is empty.';
      return;
    }

    const list = document.createElement('ul');
    items.forEach((item) => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const remove = document.createElement('button');
      link.href = productUrl(item.url);
      link.textContent = item.name;
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove ${item.name} from wishlist`);
      remove.addEventListener('click', () => {
        try {
          toggleWishlist(item);
          heading.focus();
        } catch {
          status.textContent = 'Unable to remove this plan. Please try again.';
        }
      });
      row.append(link, remove);
      list.append(row);
    });
    content.append(list);
  }

  function open() {
    state.closeAll(trigger);
    render();
    trigger.setAttribute('aria-expanded', 'true');
  }

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    if (trigger.getAttribute('aria-expanded') === 'true') {
      trigger.setAttribute('aria-expanded', 'false');
    } else {
      open();
    }
  });
  popup.addEventListener('click', (event) => event.stopPropagation());
  document.addEventListener('wishlistopen', () => {
    open();
    heading.focus();
  });
  document.addEventListener('wishlistchange', () => {
    if (trigger.getAttribute('aria-expanded') === 'true') render();
  });
}
