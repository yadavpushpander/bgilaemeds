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
 * The Get Quote CTA (.ctabody) is handed over to the hero-product block.
 */

function blockName(table) {
  const first = table.querySelector('tr');
  return first ? first.textContent.trim().toLowerCase().replace(/\s+/g, '-') : '';
}

function handOverCta(element, document) {
  const ctaBody = element.querySelector('.ctabody');
  if (!ctaBody) return;
  const link = ctaBody.querySelector('a[href]');
  const overview = element.closest('.product-overview');
  if (!link || !overview) {
    ctaBody.remove();
    return;
  }
  // 1) hero already parsed: append the CTA to its text cell
  const heroTable = [...overview.querySelectorAll('table')].find((t) => blockName(t) === 'hero-product');
  if (heroTable) {
    const rows = heroTable.querySelectorAll('tr');
    const cell = rows[rows.length - 1] && rows[rows.length - 1].querySelector('td');
    if (cell) {
      if (!cell.textContent.trim()) cell.appendChild(document.createComment(' field:text '));
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = link.textContent.trim();
      p.appendChild(a);
      cell.appendChild(p);
      ctaBody.remove();
      return;
    }
  }
  // 2) hero not parsed yet: move the CTA into the hero source element
  const heroSource = overview.querySelector('.product_over');
  if (heroSource) {
    heroSource.appendChild(ctaBody);
    return;
  }
  // 3) no hero at all: keep the CTA as default content before the block
  element.before(ctaBody);
}

export default function parse(element, { document }) {
  handOverCta(element, document);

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
