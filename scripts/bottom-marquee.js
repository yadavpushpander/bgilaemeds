/*
 * Green scrolling notice fixed to the bottom of the page, same as the live site.
 * The text is hardcoded here: change BOTTOM_MARQUEE_TEXT to update it, or set it to ''
 * to hide the strip. Styles: styles/lazy-styles.css (.bottom-marquee).
 */

export const BOTTOM_MARQUEE_TEXT = 'Chatbot Temporarily Unavailable. Our chatbot is currently undergoing scheduled maintenance and will be available again soon. We’re still here to help! You can reach us through any of the following channels: Call: 1800 209 5858 Missed Call: 8080945060 SMS: WORRY to 575758 Email: careforyou@bajajgeneral.com  We regret the inconvenience and appreciate your patience.';

export default function loadBottomMarquee() {
  if (!BOTTOM_MARQUEE_TEXT || document.querySelector('.bottom-marquee')) return;
  const bar = document.createElement('div');
  bar.className = 'bottom-marquee';
  bar.setAttribute('role', 'marquee');
  const track = document.createElement('div');
  track.className = 'bottom-marquee-track';
  const text = document.createElement('p');
  text.className = 'bottom-marquee-text';
  text.textContent = BOTTOM_MARQUEE_TEXT;
  track.append(text);
  bar.append(track);
  document.body.append(bar);
}
