/* eslint-disable */
/* global WebImporter */

import heroProductParser from './parsers/hero-product.js';
import accordionFeaturesParser from './parsers/accordion-features.js';
import columnsTextImageParser from './parsers/columns-text-image.js';
import cardsBigNumberParser from './parsers/cards-big-number.js';
import cardsTextGridParser from './parsers/cards-text-grid.js';
import tableBorderedParser from './parsers/table-bordered.js';
import cardsNumberedParser from './parsers/cards-numbered.js';
import cardsPlanParser from './parsers/cards-plan.js';
import cardsImageParser from './parsers/cards-image.js';
import columnsPromoParser from './parsers/columns-promo.js';
import cardsAccentParser from './parsers/cards-accent.js';
import tabsGuideParser from './parsers/tabs-guide.js';
import cardsIconLinkParser from './parsers/cards-icon-link.js';
import tabsFaqParser from './parsers/tabs-faq.js';
import tabsVideoParser from './parsers/tabs-video.js';
import cardsProductParser from './parsers/cards-product.js';
import tabsToolsParser from './parsers/tabs-tools.js';
import carouselReviewParser from './parsers/carousel-review.js';
import bajajCleanupTransformer from './transformers/bajaj-cleanup.js';
import bajajSectionsTransformer from './transformers/bajaj-sections.js';

const PAGE_TEMPLATE = {
  "name": "health-insurance-plans",
  "urls": [
    "https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html"
  ],
  "representativeUrl": "https://www.bajajgeneralinsurance.com/health-insurance-plans/comprehensive-health-insurance.html",
  "description": "Health insurance product plan pages (hero with key features, coverage cards, tables, guides, FAQs, testimonials)",
  "blocks": [
    {
      "name": "hero-product",
      "instances": [
        ".product-overview .product_over"
      ]
    },
    {
      "name": "accordion-features",
      "instances": [
        ".product-overview .myhealth-right-box"
      ]
    },
    {
      "name": "columns-text-image",
      "instances": [
        ".textBanner .textBanner_container"
      ]
    },
    {
      "name": "cards-big-number",
      "instances": [
        ".listCards .num-block"
      ]
    },
    {
      "name": "cards-text-grid",
      "instances": [
        ".inclusionExclusion .only-one-inclusion"
      ]
    },
    {
      "name": "table-bordered",
      "instances": [
        ".table .table-wrapper"
      ]
    },
    {
      "name": "cards-numbered",
      "instances": [
        ".contentCards .content-cards.swiper"
      ]
    },
    {
      "name": "cards-plan",
      "instances": [
        ".tilePack .diffcoverageBoxes"
      ]
    },
    {
      "name": "cards-image",
      "instances": [
        ".imageCards .whychooseContent"
      ]
    },
    {
      "name": "columns-promo",
      "instances": [
        ".longPromoBanner .godigitalBox"
      ]
    },
    {
      "name": "cards-accent",
      "instances": [
        ".sliderCards .cards.swiper"
      ]
    },
    {
      "name": "tabs-guide",
      "instances": [
        ".HowtoList .travel-right-box .tab-contant"
      ]
    },
    {
      "name": "cards-icon-link",
      "instances": [
        ".cardLayout:has(.cardcta) .fixcardContent"
      ]
    },
    {
      "name": "tabs-faq",
      "instances": [
        ".faq .faq-wrapper > .tab-contant"
      ]
    },
    {
      "name": "tabs-video",
      "instances": [
        ".videoLayout .wrapperfull"
      ]
    },
    {
      "name": "cards-product",
      "instances": [
        ".blogCard .claimprocessContent"
      ]
    },
    {
      "name": "tabs-tools",
      "instances": [
        ".cardLayout:not(:has(.cardcta)) .fixcardContent"
      ]
    },
    {
      "name": "carousel-review",
      "instances": [
        ".reviewCards .testimonialsContent"
      ]
    }
  ],
  "urlPattern": "/health-insurance-plans/*",
  "sections": [
    {
      "id": "section-1",
      "name": "Product hero with key-features panel",
      "selector": [
        ".product-overview"
      ],
      "style": "blue-gradient, split",
      "blocks": [
        "hero-product",
        "accordion-features"
      ],
      "defaultContent": [
        ".product-overview .simplifly-title"
      ]
    },
    {
      "id": "section-2",
      "name": "Breadcrumb bar",
      "selector": [
        ".breadcrumb"
      ],
      "style": "dark-blue-gradient",
      "blocks": [],
      "defaultContent": [
        ".breadcrumb .menutag"
      ]
    },
    {
      "id": "section-3",
      "name": "What is Comprehensive Health Insurance",
      "selector": [
        ".textBanner"
      ],
      "style": null,
      "blocks": [
        "columns-text-image"
      ],
      "defaultContent": [
        ".textBanner h2.section-title"
      ]
    },
    {
      "id": "section-4",
      "name": "Quick Overview",
      "selector": [
        ".listCards:nth-of-type(4)"
      ],
      "style": "light-cyan",
      "blocks": [
        "cards-big-number"
      ],
      "defaultContent": [
        "h2.heading2"
      ]
    },
    {
      "id": "section-5",
      "name": "Why Choose Bajaj General",
      "selector": [
        ".inclusionExclusion"
      ],
      "style": "light-grey",
      "blocks": [
        "cards-text-grid"
      ],
      "defaultContent": [
        ".inclusionExclusion .monew-pagetitle"
      ]
    },
    {
      "id": "section-6",
      "name": "At a Glance table",
      "selector": [
        ".table"
      ],
      "style": null,
      "blocks": [
        "table-bordered"
      ],
      "defaultContent": [
        ".table h2.compare-title",
        ".table .compare-subtitle"
      ]
    },
    {
      "id": "section-7",
      "name": "Benefits of Comprehensive Health Insurance",
      "selector": [
        ".contentCards:nth-of-type(7)"
      ],
      "style": "light-blue-gradient",
      "blocks": [
        "cards-numbered"
      ],
      "defaultContent": [
        "h2.secContheading",
        ".content-cards-subtitle"
      ]
    },
    {
      "id": "section-8",
      "name": "Things to Consider",
      "selector": [
        ".contentCards:nth-of-type(8)"
      ],
      "style": "light-blue-gradient",
      "blocks": [
        "cards-numbered"
      ],
      "defaultContent": [
        "h2.secContheading",
        ".content-cards-subtitle"
      ]
    },
    {
      "id": "section-9",
      "name": "Comprehensive Health plans",
      "selector": [
        ".tilePack"
      ],
      "style": "blue-gradient, centered",
      "blocks": [
        "cards-plan"
      ],
      "defaultContent": []
    },
    {
      "id": "section-10",
      "name": "What Does Health Insurance Extensively Cover",
      "selector": [
        ".listCards:nth-of-type(10)"
      ],
      "style": "light-cyan",
      "blocks": [
        "cards-big-number"
      ],
      "defaultContent": [
        "h2.heading2"
      ]
    },
    {
      "id": "section-11",
      "name": "Why Insure Your Health with Bajaj General",
      "selector": [
        ".imageCards:nth-of-type(11)"
      ],
      "style": null,
      "blocks": [
        "cards-image"
      ],
      "defaultContent": [
        ".secHeadingBox"
      ]
    },
    {
      "id": "section-12",
      "name": "Meet Our Expert",
      "selector": [
        ".longPromoBanner:nth-of-type(12)"
      ],
      "style": null,
      "blocks": [
        "columns-promo"
      ],
      "defaultContent": []
    },
    {
      "id": "section-13",
      "name": "Why Invest Right Now",
      "selector": [
        ".listCards:nth-of-type(13)"
      ],
      "style": "light-cyan",
      "blocks": [
        "cards-big-number"
      ],
      "defaultContent": [
        "h2.heading2"
      ]
    },
    {
      "id": "section-14",
      "name": "How to Calculate Premiums",
      "selector": [
        ".contentCards:nth-of-type(14)"
      ],
      "style": "light-blue-gradient",
      "blocks": [
        "cards-numbered"
      ],
      "defaultContent": [
        "h2.secContheading",
        ".content-cards-subtitle"
      ]
    },
    {
      "id": "section-15",
      "name": "Factors Affecting Premium",
      "selector": [
        ".sliderCards:nth-of-type(15)"
      ],
      "style": null,
      "blocks": [
        "cards-accent"
      ],
      "defaultContent": [
        "h2.secheading",
        ".slider-cards__subtitle"
      ]
    },
    {
      "id": "section-16",
      "name": "How to Reduce Premiums",
      "selector": [
        ".contentCards:nth-of-type(16)"
      ],
      "style": "light-blue-gradient",
      "blocks": [
        "cards-numbered"
      ],
      "defaultContent": [
        "h2.secContheading",
        ".content-cards-subtitle"
      ]
    },
    {
      "id": "section-17",
      "name": "GST on Comprehensive Insurance",
      "selector": [
        ".sliderCards:nth-of-type(17)"
      ],
      "style": null,
      "blocks": [
        "cards-accent"
      ],
      "defaultContent": [
        "h2.secheading",
        ".slider-cards__subtitle"
      ]
    },
    {
      "id": "section-18",
      "name": "Step-by-Step Guide",
      "selector": [
        ".HowtoList"
      ],
      "style": "teal-gradient, split",
      "blocks": [
        "tabs-guide"
      ],
      "defaultContent": [
        ".HowtoList .simplifly-title",
        ".HowtoList .travel-left-box",
        ".HowtoList h3.guides-title"
      ]
    },
    {
      "id": "section-19",
      "name": "Download Policy Document",
      "selector": [
        ".cardLayout:nth-of-type(19)"
      ],
      "style": null,
      "blocks": [
        "cards-icon-link"
      ],
      "defaultContent": [
        ".secHeadingBox",
        ".ctaDiv.cardcta"
      ]
    },
    {
      "id": "section-20",
      "name": "Health Insurance Terms",
      "selector": [
        ".listCards:nth-of-type(20)"
      ],
      "style": "light-cyan",
      "blocks": [
        "cards-big-number"
      ],
      "defaultContent": [
        "h2.heading2"
      ]
    },
    {
      "id": "section-21",
      "name": "FAQ",
      "selector": [
        ".faq"
      ],
      "style": null,
      "blocks": [
        "tabs-faq"
      ],
      "defaultContent": [
        ".faq h2.faq-title"
      ]
    },
    {
      "id": "section-22",
      "name": "Insurance Samjho videos",
      "selector": [
        ".videoLayout"
      ],
      "style": "dark",
      "blocks": [
        "tabs-video"
      ],
      "defaultContent": [
        ".videoLayout .secHeadingBox",
        ".videoLayout a.headingCta"
      ]
    },
    {
      "id": "section-23",
      "name": "Other Health Insurance Products",
      "selector": [
        ".blogCard"
      ],
      "style": null,
      "blocks": [
        "cards-product"
      ],
      "defaultContent": [
        ".blogCard .secHeadingBox"
      ]
    },
    {
      "id": "section-24",
      "name": "Tools",
      "selector": [
        ".cardLayout:nth-of-type(24)"
      ],
      "style": null,
      "blocks": [
        "tabs-tools"
      ],
      "defaultContent": [
        ".secHeadingBox"
      ]
    },
    {
      "id": "section-25",
      "name": "Download App",
      "selector": [
        ".longPromoBanner:nth-of-type(25)"
      ],
      "style": null,
      "blocks": [
        "columns-promo"
      ],
      "defaultContent": []
    },
    {
      "id": "section-26",
      "name": "Customer Testimonials",
      "selector": [
        ".reviewCards"
      ],
      "style": "dark",
      "blocks": [
        "carousel-review"
      ],
      "defaultContent": [
        ".reviewCards .secHeadingBox"
      ]
    },
    {
      "id": "section-27",
      "name": "Award and Accolades",
      "selector": [
        ".imageCards:nth-of-type(27)"
      ],
      "style": null,
      "blocks": [
        "cards-image"
      ],
      "defaultContent": [
        ".secHeadingBox"
      ]
    },
    {
      "id": "section-28",
      "name": "Popular Searches",
      "selector": [
        ".popularsearch"
      ],
      "style": "light-grey",
      "blocks": [],
      "defaultContent": [
        ".popularsearch .monew-pagetitle",
        ".popularsearch .popular_searchbox"
      ]
    }
  ]
};

const parsers = {
  'hero-product': heroProductParser,
  'accordion-features': accordionFeaturesParser,
  'columns-text-image': columnsTextImageParser,
  'cards-big-number': cardsBigNumberParser,
  'cards-text-grid': cardsTextGridParser,
  'table-bordered': tableBorderedParser,
  'cards-numbered': cardsNumberedParser,
  'cards-plan': cardsPlanParser,
  'cards-image': cardsImageParser,
  'columns-promo': columnsPromoParser,
  'cards-accent': cardsAccentParser,
  'tabs-guide': tabsGuideParser,
  'cards-icon-link': cardsIconLinkParser,
  'tabs-faq': tabsFaqParser,
  'tabs-video': tabsVideoParser,
  'cards-product': cardsProductParser,
  'tabs-tools': tabsToolsParser,
  'carousel-review': carouselReviewParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [bajajSectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [bajajCleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
