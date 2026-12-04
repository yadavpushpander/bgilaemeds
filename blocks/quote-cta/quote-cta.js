export default function decorate(block) {
  const action = block.querySelector('a[href]');
  action?.classList.add('quote-cta-action');
}
