/* eslint-disable */
/* global WebImporter */

/**
 * Parser for columns-promo. Base: columns.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .longPromoBanner .godigitalBox
 * Columns block (xwalk): no field hints. One row: [image | H2 + paragraph + CTA link(s)].
 * App-store badges (font icons + text) become plain text links ("Get it on Google Play").
 */
export default function parse(element, { document }) {
  const imageCell = [];
  const img = element.querySelector('.godigitalImg img') || element.querySelector('img');
  if (img) imageCell.push(img);

  const textCell = [];
  const heading = element.querySelector('.godigitalHeading h1, .godigitalHeading h2, .godigitalHeading h3, h2, h3');
  if (heading) {
    const h2 = document.createElement('h2');
    h2.textContent = heading.textContent.trim();
    textCell.push(h2);
  }
  element.querySelectorAll('.godigitalHeading p, .godigitalCardDescription').forEach((p) => {
    if (!p.textContent.trim() || textCell.some((n) => n.textContent === p.textContent.trim())) return;
    const np = document.createElement('p');
    np.textContent = p.textContent.trim();
    textCell.push(np);
  });

  // CTA links (download / appointment) and store badges
  const links = [...element.querySelectorAll('.downloadCta a[href], .platformLogos a[href], .storeLogo a[href]')]
    .filter((a, i, arr) => arr.indexOf(a) === i);
  links.forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('javascript')) return;
    const label = [...link.querySelectorAll('p')].map((p) => p.textContent.trim()).filter(Boolean).join(' ')
      || link.textContent.trim();
    if (!label) return;
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = label;
    p.appendChild(a);
    textCell.push(p);
  });

  const cells = [[imageCell, textCell]];

  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-promo', cells });
  element.replaceWith(block);
}
