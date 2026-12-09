/* eslint-disable */
/* global WebImporter */

/**
 * Parser for accordion-features. Base: accordion.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .product-overview .myhealth-right-box
 * Model (xwalk): container of accordion-features-item (summary: richtext, text: richtext).
 * Rows:
 *   - intro row: [title + description | (empty)]
 *   - one row per .myhealth_acco: [title + subtitle | bulleted list of coverage items]
 * The Get Quote CTA (.ctabody) is dropped when the page has a hero-product: that block leaves
 * its quoteLink blank so it shows the quote form, which this panel then hosts. Without a hero,
 * the CTA stays as default content before the block.
 */

function blockName(table) {
  const first = table.querySelector('tr');
  return first ? first.textContent.trim().toLowerCase().replace(/\s+/g, '-') : '';
}

function handOverCta(element) {
  const ctaBody = element.querySelector('.ctabody');
  if (!ctaBody) return;
  const overview = element.closest('.product-overview');
  const hasHero = overview && (overview.querySelector('.product_over')
    || [...overview.querySelectorAll('table')].some((t) => blockName(t) === 'hero-product'));
  if (!ctaBody.querySelector('a[href]') || hasHero) {
    ctaBody.remove();
    return;
  }
  element.before(ctaBody);
}

export default function parse(element, { document }) {
  handOverCta(element);

  const cells = [];

  // Intro row: "Key Features" + description
  const intro = element.querySelector('.myhealthtitle');
  if (intro) {
    const introFrag = document.createDocumentFragment();
    const paras = [...intro.querySelectorAll('p')].filter((p) => p.textContent.trim());
    if (paras.length) {
      introFrag.appendChild(document.createComment(' field:summary '));
      paras.forEach((p, i) => {
        const np = document.createElement('p');
        if (i === 0) {
          const strong = document.createElement('strong');
          strong.textContent = p.textContent.trim();
          np.appendChild(strong);
        } else {
          np.textContent = p.textContent.trim();
        }
        introFrag.appendChild(np);
      });
      cells.push([introFrag, '']);
    }
  }

  // Collapsible items
  element.querySelectorAll('.myhealth_acco').forEach((item) => {
    const toggle = item.querySelector(':scope > a') || item;
    const title = toggle.querySelector('p');
    const subtitle = toggle.querySelector('div > i, i:not([class])');

    const summaryFrag = document.createDocumentFragment();
    if (title || subtitle) {
      summaryFrag.appendChild(document.createComment(' field:summary '));
      if (title) {
        const p = document.createElement('p');
        p.textContent = title.textContent.trim();
        summaryFrag.appendChild(p);
      }
      if (subtitle && subtitle.textContent.trim()) {
        const p = document.createElement('p');
        p.textContent = subtitle.textContent.trim();
        summaryFrag.appendChild(p);
      }
    }

    const bodyFrag = document.createDocumentFragment();
    const entries = [...item.querySelectorAll('.myhealth_acco_text .coverage_list')];
    if (entries.length) {
      bodyFrag.appendChild(document.createComment(' field:text '));
      const ul = document.createElement('ul');
      entries.forEach((entry) => {
        const name = entry.querySelector('.cov_list_title p, .cov_list_title li:last-child');
        const data = [...entry.querySelectorAll('.cov_list_data p')].filter((p) => p.textContent.trim());
        if (!name && !data.length) return;
        const li = document.createElement('li');
        if (name) {
          const strong = document.createElement('strong');
          strong.textContent = name.textContent.trim();
          li.appendChild(strong);
        }
        data.forEach((p) => {
          if (li.childNodes.length) li.appendChild(document.createElement('br'));
          li.append(...p.childNodes);
        });
        ul.appendChild(li);
      });
      bodyFrag.appendChild(ul);
    } else {
      const content = item.querySelector('.myhealth_acco_text');
      if (content && content.textContent.trim()) {
        bodyFrag.appendChild(document.createComment(' field:text '));
        bodyFrag.append(...content.childNodes);
      }
    }

    cells.push([summaryFrag, bodyFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'accordion-features', cells });
  element.replaceWith(block);
}
