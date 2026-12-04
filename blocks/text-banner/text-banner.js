export default function decorate(block) {
  const content = block.querySelector(':scope > div > div');
  if (!content) return;

  const banner = document.createElement('aside');
  banner.append(...content.childNodes);
  content.append(banner);
}
