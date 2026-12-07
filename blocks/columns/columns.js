import { loadCSS } from '../../scripts/aem.js';

// Columns options that use their own design (the upload to AEM Author keeps a block's options,
// but stores every column-type block as plain "Columns")
const VARIANTS = {
  promo: 'columns-promo',
  illustration: 'columns-text-image',
};

/**
 * Renders the block with a variant's own code and styles.
 * @param {Element} block the block element
 * @param {string} name the variant block name
 */
async function decorateVariant(block, name) {
  const base = `${window.hlx.codeBasePath}/blocks/${name}/${name}`;
  const [, mod] = await Promise.all([loadCSS(`${base}.css`), import(`${base}.js`)]);
  block.classList.replace('columns', name);
  block.parentElement?.classList.replace('columns-wrapper', `${name}-wrapper`);
  block.closest('.section')?.classList.add(`${name}-container`);
  await mod.default(block);
}

export default async function decorate(block) {
  const variant = Object.keys(VARIANTS).find((cls) => block.classList.contains(cls));
  if (variant) {
    await decorateVariant(block, VARIANTS[variant]);
    return;
  }

  const cols = [...block.firstElementChild.children];
  block.classList.add(`columns-${cols.length}-cols`);

  // setup image columns
  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        if (picWrapper && picWrapper.children.length === 1) {
          // picture is only content in column
          picWrapper.classList.add('columns-img-col');
        }
      }
    });
  });
}
