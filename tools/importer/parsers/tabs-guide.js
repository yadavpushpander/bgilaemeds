/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-guide. Base: tabs.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .HowtoList .travel-right-box .tab-contant
 * Model (xwalk): container of tabs-guide-item
 *   title (text) | content_heading (text), content_headingType (collapsed),
 *   content_image (reference), content_richtext (richtext) — content_* grouped in one cell.
 * One row per tab: [label | video thumbnail + ordered steps + CTA].
 * Labels come from a.guide-accordian-btn; panels are the following div.guide-tabs.
 * The duplicate label list (sibling ul.guide-ul-tabs) is removed so it does not
 * become default content.
 */
export default function parse(element, { document }) {
  // Remove the desktop tab label list that duplicates the accordion buttons
  const container = element.parentElement;
  if (container) {
    container.querySelectorAll(':scope > ul.guide-ul-tabs').forEach((ul) => ul.remove());
  }

  const buttons = [...element.querySelectorAll('.guide-accordian-btn')];
  const panels = [...element.querySelectorAll('.guide-tabs')];

  const cells = [];
  panels.forEach((panel, index) => {
    const button = buttons[index];
    const label = button
      ? (button.querySelector('.guide-accord-text') || button).textContent.trim()
      : '';

    const titleFrag = document.createDocumentFragment();
    if (label) {
      titleFrag.appendChild(document.createComment(' field:title '));
      titleFrag.appendChild(document.createTextNode(label));
    }

    const contentFrag = document.createDocumentFragment();

    const img = panel.querySelector('.guide-video-box img, img.guide-bgimg, img');
    if (img) {
      contentFrag.appendChild(document.createComment(' field:content_image '));
      contentFrag.appendChild(img);
    }

    const richNodes = [];
    const steps = [...panel.querySelectorAll('.guide-step-li')];
    if (steps.length) {
      const ol = document.createElement('ol');
      steps.forEach((step) => {
        const desc = step.querySelector('.guide-step-description') || step;
        const text = desc.textContent.trim();
        if (!text) return;
        const li = document.createElement('li');
        li.textContent = text;
        ol.appendChild(li);
      });
      if (ol.children.length) richNodes.push(ol);
    }
    [...panel.querySelectorAll('.guide-btn-box a[href], a.know-more-btn[href]')].forEach((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = link.textContent.trim();
      p.appendChild(a);
      richNodes.push(p);
    });
    if (richNodes.length) {
      contentFrag.appendChild(document.createComment(' field:content_richtext '));
      richNodes.forEach((n) => contentFrag.appendChild(n));
    }

    cells.push([titleFrag, contentFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-guide', cells });
  element.replaceWith(block);
}
