/* eslint-disable */
/* global WebImporter */

/**
 * Section transformer for bajajgeneralinsurance.com.
 * beforeTransform: inserts <hr> section breaks (while source elements still exist),
 *   marking each break with a temporary data-excat-section-id.
 * afterTransform: adds Section Metadata (style) blocks for styled sections and
 *   removes the temporary markers / the first section's temporary <hr>.
 */

const MARKER = 'data-excat-section-id';

/**
 * Resolve the source element for a section. Tries each selector in order.
 * Falls back for `.cls:nth-of-type(n)` selectors (which depend on sibling position)
 * to the k-th element with that class, where k is the number of earlier
 * sections sharing the same base class.
 */
function resolveSection(root, section, index, sections, used) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    let el = null;
    try {
      el = root.querySelector(sel);
    } catch (e) {
      el = null;
    }
    if (el && !used.has(el)) return el;
  }
  for (const sel of selectors) {
    if (!sel) continue;
    const m = sel.match(/^(.*?):nth-of-type\(\d+\)\s*$/);
    if (!m) continue;
    const base = m[1].trim();
    let ordinal = 0;
    for (let i = 0; i < index; i += 1) {
      const prevSels = Array.isArray(sections[i].selector)
        ? sections[i].selector : [sections[i].selector];
      if (prevSels.some((s) => s && s.replace(/:nth-of-type\(\d+\)\s*$/, '').trim() === base)) {
        ordinal += 1;
      }
    }
    let candidates = [];
    try {
      candidates = [...root.querySelectorAll(base)];
    } catch (e) {
      candidates = [];
    }
    // ignore nested matches of the same class (only outermost component wrappers)
    candidates = candidates.filter((c) => !candidates.some((o) => o !== c && o.contains(c)));
    const el = candidates[ordinal];
    if (el && !used.has(el)) return el;
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = template && template.sections;
  if (!sections || sections.length < 2) return;
  const document = element.ownerDocument;

  if (hookName === 'beforeTransform') {
    const used = new Set();
    const resolved = sections.map((s, i) => {
      const el = resolveSection(element, s, i, sections, used);
      if (el) used.add(el);
      return el;
    });

    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const el = resolved[i];
      if (!el || !el.parentNode) continue;
      const hr = document.createElement('hr');
      hr.setAttribute(MARKER, sections[i].id);
      if (i === 0) {
        // first section never gets a real break; only a temporary marker if styled
        if (!sections[i].style) continue;
        hr.setAttribute('data-excat-first', 'true');
      }
      el.parentNode.insertBefore(hr, el);
    }
  }

  if (hookName === 'afterTransform') {
    const markers = [...element.querySelectorAll(`hr[${MARKER}]`)];
    const byId = new Map(markers.map((hr) => [hr.getAttribute(MARKER), hr]));

    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const start = byId.get(section.id);
      if (!start || !section.style) continue;

      const metadata = WebImporter.Blocks.createBlock(document, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });

      // place metadata at the end of the section: right before the next section break
      let next = null;
      for (let j = i + 1; j < sections.length; j += 1) {
        const candidate = byId.get(sections[j].id);
        if (candidate && candidate.isConnected) {
          next = candidate;
          break;
        }
      }
      if (next && next.parentNode) {
        next.parentNode.insertBefore(metadata, next);
      } else {
        element.appendChild(metadata);
      }
    }

    markers.forEach((hr) => {
      if (hr.hasAttribute('data-excat-first')) {
        hr.remove();
      } else {
        hr.removeAttribute(MARKER);
      }
    });
  }
}
