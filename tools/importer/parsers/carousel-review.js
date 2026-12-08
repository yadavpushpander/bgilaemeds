/* eslint-disable */
/* global WebImporter */

/**
 * Parser for carousel-review. Base: carousel.
 * Source: https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html
 * Selector: .reviewCards .testimonialsContent
 * Model (xwalk): container of carousel-review-item
 *   (media_image: reference, media_imageAlt: collapsed, content_text: richtext).
 * One row per review slide (slick clones ignored):
 *   [avatar image | H3 title, quotation, name, city, rating, date].
 */
export default function parse(element, { document }) {
  // The single, non-functional "Health" filter chip outside the block would otherwise
  // become stray default content.
  const section = element.closest('.reviewCards');
  if (section) section.querySelectorAll('.headingBox .filterBox').forEach((f) => f.remove());

  const slides = [...element.querySelectorAll('.testimonialsBox')]
    .filter((box) => !box.classList.contains('slick-cloned') && !box.closest('.slick-cloned'));

  const cells = [];
  slides.forEach((slide) => {
    const mediaFrag = document.createDocumentFragment();
    const img = slide.querySelector('.ispersonImg img, img');
    if (img) {
      mediaFrag.appendChild(document.createComment(' field:media_image '));
      mediaFrag.appendChild(img);
    }

    const nodes = [];
    const title = slide.querySelector('.testimonialsData .cardHeading');
    if (title && title.textContent.trim()) {
      const h3 = document.createElement('h3');
      h3.textContent = title.textContent.trim();
      nodes.push(h3);
    }
    const data = slide.querySelector('.testimonialsData');
    if (data) {
      [...data.querySelectorAll('p')].forEach((p) => {
        if (p === title || !p.textContent.trim()) return;
        const np = document.createElement('p');
        np.textContent = p.textContent.trim();
        nodes.push(np);
      });
    }
    const name = slide.querySelector('.cardPersonName');
    if (name && name.textContent.trim()) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = name.textContent.trim();
      p.appendChild(strong);
      nodes.push(p);
    }
    const city = slide.querySelector('.cardPersonLocation');
    if (city && city.textContent.trim()) {
      const p = document.createElement('p');
      p.textContent = city.textContent.trim();
      nodes.push(p);
    }
    const rating = slide.querySelector('.ratingStar');
    if (rating && rating.textContent.trim()) {
      const p = document.createElement('p');
      p.textContent = rating.textContent.trim();
      nodes.push(p);
    }
    const date = slide.querySelector('.dateBox');
    if (date && date.textContent.trim()) {
      const p = document.createElement('p');
      p.textContent = date.textContent.trim();
      nodes.push(p);
    }

    const contentFrag = document.createDocumentFragment();
    if (nodes.length) {
      contentFrag.appendChild(document.createComment(' field:content_text '));
      nodes.forEach((n) => contentFrag.appendChild(n));
    }

    cells.push([mediaFrag, contentFrag]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'carousel-review', cells });
  element.replaceWith(block);
}
