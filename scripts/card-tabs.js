let blockCount = 0;

function activateTab(panels, selected) {
  panels.forEach((panel, tab) => {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
  });
}

function navigateTabs(event) {
  const tabs = [...event.currentTarget.children];
  const index = tabs.indexOf(event.target);
  const positions = {
    ArrowLeft: (index + tabs.length - 1) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  const next = tabs[positions[event.key]];
  if (!next) return;
  event.preventDefault();
  next.click();
  next.focus();
}

/** Build accessible tabs for grouped cards, with the first panel visible. */
export default function buildCardTabs(block, groups, { className, label: title, intro }, render) {
  blockCount += 1;
  const panels = new Map();
  const tabs = document.createElement('div');
  tabs.className = className;
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', title);
  tabs.addEventListener('keydown', navigateTabs);
  block.replaceChildren();
  (intro || block).append(tabs);

  groups.forEach((cards, label) => {
    const id = `${className}-${blockCount}-${tabs.childElementCount}`;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = `${id}-tab`;
    tab.textContent = label;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', id);
    tab.addEventListener('click', () => activateTab(panels, tab));
    tabs.append(tab);

    const panel = document.createElement('div');
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panels.set(tab, panel);
    panel.hidden = panels.size > 1;
    block.append(panel);
    render(panel, cards, label);
  });
  activateTab(panels, tabs.firstElementChild);
}
