/**
 * Text beside an illustration. Marks picture-only columns so CSS can size them.
 * @param {Element} block the block element
 */
export default function decorate(block) {
  const cols = [...(block.firstElementChild?.children || [])];
  block.classList.add(`columns-text-image-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      const picOnly = pic && col.textContent.trim() === '' && col.querySelectorAll('picture').length === 1;
      col.classList.add(picOnly ? 'columns-text-image-img-col' : 'columns-text-image-text-col');
    });
  });
}
