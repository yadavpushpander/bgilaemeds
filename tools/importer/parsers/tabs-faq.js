/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-faq. Base: tabs.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .faq .faq-wrapper > .tab-contant
 * Model (xwalk): container of tabs-faq-item (title: text, question: text, answer: richtext).
 * One row per question: [tab label | question | answer]; rows sharing a label form one panel.
 * Tab labels come from the sibling ul.faq-tabs (outside the block element), paired with
 * the .faq-category-panel panels by document order (panel id as fallback). The ul is
 * removed so it does not become default content.
 */
export default function parse(element, { document }) {
  const wrapper = element.parentElement;
  const tabList = wrapper ? wrapper.querySelector(':scope > ul.faq-tabs') : null;
  const labels = tabList
    ? [...tabList.querySelectorAll(':scope > li')].map((li) => li.textContent.trim())
    : [];
  if (tabList) tabList.remove();

  let panels = [...element.querySelectorAll('.faq-category-panel')];
  if (!panels.length) panels = [element];

  const cells = [];
  panels.forEach((panel, index) => {
    const label = labels[index] || panel.getAttribute('id') || '';
    panel.querySelectorAll('.accordian-card').forEach((card) => {
      const questionEl = card.querySelector('.accoridan-title, .faq-accrodian-btn h3, h3');
      const answerEl = card.querySelector('.accordian-description') || card.querySelector('.accordian-contant-box');
      const question = questionEl ? questionEl.textContent.trim() : '';

      const titleFrag = document.createDocumentFragment();
      if (label) {
        titleFrag.appendChild(document.createComment(' field:title '));
        titleFrag.appendChild(document.createTextNode(label));
      }

      const questionFrag = document.createDocumentFragment();
      if (question) {
        questionFrag.appendChild(document.createComment(' field:question '));
        questionFrag.appendChild(document.createTextNode(question));
      }

      const answerFrag = document.createDocumentFragment();
      if (answerEl) {
        const nodes = [...answerEl.children].filter((el) => el.textContent.trim() || el.querySelector('img'));
        if (nodes.length) {
          answerFrag.appendChild(document.createComment(' field:answer '));
          nodes.forEach((n) => answerFrag.appendChild(n));
        } else if (answerEl.textContent.trim()) {
          answerFrag.appendChild(document.createComment(' field:answer '));
          const p = document.createElement('p');
          p.textContent = answerEl.textContent.trim();
          answerFrag.appendChild(p);
        }
      }

      if (!question && !answerFrag.childNodes.length) return;
      cells.push([titleFrag, questionFrag, answerFrag]);
    });
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'tabs-faq', cells });
  element.replaceWith(block);
}
