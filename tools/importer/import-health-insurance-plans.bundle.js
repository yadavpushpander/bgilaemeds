/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-health-insurance-plans.js
  var import_health_insurance_plans_exports = {};
  __export(import_health_insurance_plans_exports, {
    default: () => import_health_insurance_plans_default
  });

  // tools/importer/parsers/hero-product.js
  function parse(element, { document }) {
    const image = element.querySelector(".myhealth-left-box img, img.travel-banner-img") || element.querySelector("img:not(.discover-arrow)");
    const heading = element.querySelector("h1, .discover-title, h2");
    const ctaLink = element.querySelector(".ctabody a[href]");
    const cells = [];
    const imageFrag = document.createDocumentFragment();
    if (image) {
      imageFrag.appendChild(document.createComment(" field:image "));
      imageFrag.appendChild(image);
    }
    cells.push([imageFrag]);
    const textFrag = document.createDocumentFragment();
    if (heading || ctaLink) {
      textFrag.appendChild(document.createComment(" field:text "));
      if (heading) {
        const h1 = document.createElement("h1");
        h1.textContent = heading.textContent.trim();
        textFrag.appendChild(h1);
      }
      if (ctaLink) {
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = ctaLink.getAttribute("href");
        a.textContent = ctaLink.textContent.trim();
        p.appendChild(a);
        textFrag.appendChild(p);
      }
    }
    cells.push([textFrag]);
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-product", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion-features.js
  function blockName(table) {
    const first = table.querySelector("tr");
    return first ? first.textContent.trim().toLowerCase().replace(/\s+/g, "-") : "";
  }
  function handOverCta(element, document) {
    const ctaBody = element.querySelector(".ctabody");
    if (!ctaBody) return;
    const link = ctaBody.querySelector("a[href]");
    const overview = element.closest(".product-overview");
    if (!link || !overview) {
      ctaBody.remove();
      return;
    }
    const heroTable = [...overview.querySelectorAll("table")].find((t) => blockName(t) === "hero-product");
    if (heroTable) {
      const rows = heroTable.querySelectorAll("tr");
      const cell = rows[rows.length - 1] && rows[rows.length - 1].querySelector("td");
      if (cell) {
        if (!cell.textContent.trim()) cell.appendChild(document.createComment(" field:text "));
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = link.getAttribute("href");
        a.textContent = link.textContent.trim();
        p.appendChild(a);
        cell.appendChild(p);
        ctaBody.remove();
        return;
      }
    }
    const heroSource = overview.querySelector(".product_over");
    if (heroSource) {
      heroSource.appendChild(ctaBody);
      return;
    }
    element.before(ctaBody);
  }
  function parse2(element, { document }) {
    handOverCta(element, document);
    const cells = [];
    const intro = element.querySelector(".myhealthtitle");
    if (intro) {
      const introFrag = document.createDocumentFragment();
      const paras = [...intro.querySelectorAll("p")].filter((p) => p.textContent.trim());
      if (paras.length) {
        introFrag.appendChild(document.createComment(" field:summary "));
        paras.forEach((p, i) => {
          const np = document.createElement("p");
          if (i === 0) {
            const strong = document.createElement("strong");
            strong.textContent = p.textContent.trim();
            np.appendChild(strong);
          } else {
            np.textContent = p.textContent.trim();
          }
          introFrag.appendChild(np);
        });
        cells.push([introFrag, ""]);
      }
    }
    element.querySelectorAll(".myhealth_acco").forEach((item) => {
      const toggle = item.querySelector(":scope > a") || item;
      const title = toggle.querySelector("p");
      const subtitle = toggle.querySelector("div > i, i:not([class])");
      const summaryFrag = document.createDocumentFragment();
      if (title || subtitle) {
        summaryFrag.appendChild(document.createComment(" field:summary "));
        if (title) {
          const p = document.createElement("p");
          p.textContent = title.textContent.trim();
          summaryFrag.appendChild(p);
        }
        if (subtitle && subtitle.textContent.trim()) {
          const p = document.createElement("p");
          p.textContent = subtitle.textContent.trim();
          summaryFrag.appendChild(p);
        }
      }
      const bodyFrag = document.createDocumentFragment();
      const entries = [...item.querySelectorAll(".myhealth_acco_text .coverage_list")];
      if (entries.length) {
        bodyFrag.appendChild(document.createComment(" field:text "));
        const ul = document.createElement("ul");
        entries.forEach((entry) => {
          const name = entry.querySelector(".cov_list_title p, .cov_list_title li:last-child");
          const data = [...entry.querySelectorAll(".cov_list_data p")].filter((p) => p.textContent.trim());
          if (!name && !data.length) return;
          const li = document.createElement("li");
          if (name) {
            const strong = document.createElement("strong");
            strong.textContent = name.textContent.trim();
            li.appendChild(strong);
          }
          data.forEach((p) => {
            if (li.childNodes.length) li.appendChild(document.createElement("br"));
            li.append(...p.childNodes);
          });
          ul.appendChild(li);
        });
        bodyFrag.appendChild(ul);
      } else {
        const content = item.querySelector(".myhealth_acco_text");
        if (content && content.textContent.trim()) {
          bodyFrag.appendChild(document.createComment(" field:text "));
          bodyFrag.append(...content.childNodes);
        }
      }
      cells.push([summaryFrag, bodyFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "accordion-features", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-text-image.js
  function parse3(element, { document }) {
    const left = element.querySelector(".content-left");
    const right = element.querySelector(".content-right");
    const textCell = [];
    if (left) {
      [...left.children].forEach((child) => {
        if (child.textContent.trim() || child.querySelector("img")) textCell.push(child);
      });
    }
    const imageCell = [];
    const img = right && right.querySelector("img") || element.querySelector("img");
    if (img) imageCell.push(img);
    const cells = [[textCell, imageCell]];
    const block = WebImporter.Blocks.createBlock(document, { name: "columns-text-image", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-big-number.js
  function parse4(element, { document }) {
    const items = [...element.querySelectorAll("li.num-row")];
    const fallback = items.length ? items : [...element.querySelectorAll(":scope > ul > li")];
    const cells = [];
    fallback.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const img = item.querySelector("img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const textFrag = document.createDocumentFragment();
      const num = item.querySelector(".num-txt");
      const contents = [...item.querySelectorAll(".num-cont, p")].filter((p, i, arr) => arr.indexOf(p) === i && !p.closest(".num-txt"));
      const unique = contents.filter((p) => !contents.some((o) => o !== p && o.contains(p)));
      if (num && num.textContent.trim() || unique.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (num && num.textContent.trim()) {
          const p = document.createElement("p");
          p.textContent = num.textContent.trim();
          textFrag.appendChild(p);
        }
        unique.forEach((p) => textFrag.appendChild(p));
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-big-number", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-text-grid.js
  function parse5(element, { document }) {
    let items = [...element.querySelectorAll("ul.inclusiongreen > li")];
    if (!items.length) items = [...element.querySelectorAll("ul > li")];
    const cells = [];
    items.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const img = item.querySelector("img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const textFrag = document.createDocumentFragment();
      const content = [...item.querySelectorAll("h1, h2, h3, h4, h5, h6, p, ul, ol")].filter((el) => el.textContent.trim()).filter((el, _, arr) => !arr.some((o) => o !== el && o.contains(el)));
      if (content.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        content.forEach((el) => textFrag.appendChild(el));
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-text-grid", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/table-bordered.js
  function parse6(element, { document }) {
    const table = element.querySelector("table") || element;
    const rows = [...table.querySelectorAll("tr")];
    const width = Math.max(1, ...rows.map((r) => r.querySelectorAll(":scope > th, :scope > td").length));
    function buildCell(source, index) {
      const frag = document.createDocumentFragment();
      if (!source) return frag;
      const blocks = [...source.querySelectorAll(":scope > p, :scope > ul, :scope > ol, :scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6")].filter((el) => el.textContent.trim() || el.querySelector("img"));
      const text = source.textContent.trim();
      if (!blocks.length && !text && !source.querySelector("img")) return frag;
      frag.appendChild(document.createComment(` field:column${index + 1}text `));
      if (blocks.length) {
        blocks.forEach((el) => frag.appendChild(el));
      } else {
        const p = document.createElement("p");
        p.append(...source.childNodes);
        frag.appendChild(p);
      }
      return frag;
    }
    const cells = [];
    rows.forEach((tr) => {
      const sourceCells = [...tr.querySelectorAll(":scope > th, :scope > td")];
      if (!sourceCells.some((c) => c.textContent.trim())) return;
      const row = [];
      for (let i = 0; i < width; i += 1) row.push(buildCell(sourceCells[i], i));
      cells.push(row);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "table-bordered", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-numbered.js
  function parse7(element, { document }) {
    let items = [...element.querySelectorAll(".content-info-cards")];
    if (!items.length) items = [...element.querySelectorAll(".swiper-slide")];
    const cells = [];
    items.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const img = item.querySelector("img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const num = item.querySelector(".red-box-number, .content-cards-number");
      const heading = item.querySelector(".content-cards-title h1, .content-cards-title h2, .content-cards-title h3, .content-cards-title h4, h3, h2, h4");
      const body = item.querySelector(".content-info-cards-content");
      const bodyEls = body ? [...body.children].filter((el) => el.textContent.trim() || el.querySelector("img")) : [];
      const textFrag = document.createDocumentFragment();
      if (num && num.textContent.trim() || heading || bodyEls.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (num && num.textContent.trim()) {
          const p = document.createElement("p");
          p.textContent = num.textContent.trim();
          textFrag.appendChild(p);
        }
        if (heading) {
          const h3 = document.createElement("h3");
          h3.innerHTML = heading.innerHTML.trim();
          textFrag.appendChild(h3);
        }
        bodyEls.forEach((el) => textFrag.appendChild(el));
        if (!bodyEls.length && body && body.textContent.trim()) {
          const p = document.createElement("p");
          p.append(...body.childNodes);
          textFrag.appendChild(p);
        }
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-numbered", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-plan.js
  function parse8(element, { document }) {
    const items = [...element.querySelectorAll(".innerBoxes")].filter((box) => !box.classList.contains("slick-cloned") && !box.closest(".slick-cloned"));
    const cells = [];
    items.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const icon = item.querySelector(".iconBoxes img");
      if (icon) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(icon);
      }
      const title = item.querySelector(".cardHeading, .contentHeading p, h3");
      const badge = item.querySelector(".boxTag .tagHeading, .tagHeading");
      const features = [...item.querySelectorAll(".contentDiv ul > li, ul > li")].filter((li, i, arr) => arr.indexOf(li) === i && li.textContent.trim());
      const cta = item.querySelector("a.coverageCta[href], .contentDiv > a[href]");
      const textFrag = document.createDocumentFragment();
      if (title || features.length || cta) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (title) {
          const h3 = document.createElement("h3");
          h3.textContent = title.textContent.trim();
          textFrag.appendChild(h3);
        }
        if (badge && badge.textContent.trim()) {
          const p = document.createElement("p");
          const em = document.createElement("em");
          em.textContent = badge.textContent.trim();
          p.appendChild(em);
          textFrag.appendChild(p);
        }
        if (features.length) {
          const ul = document.createElement("ul");
          features.forEach((li) => {
            const nli = document.createElement("li");
            nli.textContent = li.textContent.trim();
            ul.appendChild(nli);
          });
          textFrag.appendChild(ul);
        }
        if (cta) {
          const p = document.createElement("p");
          const a = document.createElement("a");
          a.href = cta.getAttribute("href");
          a.textContent = cta.textContent.trim();
          p.appendChild(a);
          textFrag.appendChild(p);
        }
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-plan", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-image.js
  function parse9(element, { document }) {
    const items = [...element.querySelectorAll(".whychooseBox")].filter((box) => !box.classList.contains("slick-cloned") && !box.closest(".slick-cloned"));
    const cells = [];
    items.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const img = item.querySelector(".whychooseImg img, img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const title = item.querySelector(".cardHeading");
      const descs = [...item.querySelectorAll(".cardDescription, .whychooseSecondryHeading")].filter((el) => el.textContent.trim());
      const link = item.querySelector("a[href]");
      const href = link && link.getAttribute("href");
      const textFrag = document.createDocumentFragment();
      if (title && title.textContent.trim() || descs.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (title && title.textContent.trim()) {
          const h3 = document.createElement("h3");
          if (href && !href.startsWith("javascript")) {
            const a = document.createElement("a");
            a.href = href;
            a.textContent = title.textContent.trim();
            h3.appendChild(a);
          } else {
            h3.textContent = title.textContent.trim();
          }
          textFrag.appendChild(h3);
        }
        descs.forEach((d) => {
          const p = document.createElement("p");
          p.textContent = d.textContent.trim();
          textFrag.appendChild(p);
        });
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-image", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-promo.js
  function parse10(element, { document }) {
    const imageCell = [];
    const img = element.querySelector(".godigitalImg img") || element.querySelector("img");
    if (img) imageCell.push(img);
    const textCell = [];
    const heading = element.querySelector(".godigitalHeading h1, .godigitalHeading h2, .godigitalHeading h3, h2, h3");
    if (heading) {
      const h2 = document.createElement("h2");
      h2.textContent = heading.textContent.trim();
      textCell.push(h2);
    }
    element.querySelectorAll(".godigitalHeading p, .godigitalCardDescription").forEach((p) => {
      if (!p.textContent.trim() || textCell.some((n) => n.textContent === p.textContent.trim())) return;
      const np = document.createElement("p");
      np.textContent = p.textContent.trim();
      textCell.push(np);
    });
    const links = [...element.querySelectorAll(".downloadCta a[href], .platformLogos a[href], .storeLogo a[href]")].filter((a, i, arr) => arr.indexOf(a) === i);
    links.forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("javascript")) return;
      const label = [...link.querySelectorAll("p")].map((p2) => p2.textContent.trim()).filter(Boolean).join(" ") || link.textContent.trim();
      if (!label) return;
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = href;
      a.textContent = label;
      p.appendChild(a);
      textCell.push(p);
    });
    const cells = [[imageCell, textCell]];
    const block = WebImporter.Blocks.createBlock(document, { name: "columns-promo", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-accent.js
  function parse11(element, { document }) {
    let items = [...element.querySelectorAll(".info-card")];
    if (!items.length) items = [...element.querySelectorAll(".swiper-slide")];
    items = items.filter((item) => !item.classList.contains("swiper-slide-duplicate"));
    const cells = [];
    items.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const img = item.querySelector("img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const textFrag = document.createDocumentFragment();
      const heading = item.querySelector("h1, h2, h3, h4, h5, h6");
      const paras = [...item.querySelectorAll("p, ul, ol")].filter((el) => el.textContent.trim()).filter((el, _, arr) => !arr.some((o) => o !== el && o.contains(el)));
      if (heading || paras.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (heading) {
          const h3 = document.createElement("h3");
          h3.textContent = heading.textContent.trim();
          textFrag.appendChild(h3);
        }
        paras.forEach((el) => textFrag.appendChild(el));
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-accent", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-guide.js
  function parse12(element, { document }) {
    const container = element.parentElement;
    if (container) {
      container.querySelectorAll(":scope > ul.guide-ul-tabs").forEach((ul) => ul.remove());
    }
    const buttons = [...element.querySelectorAll(".guide-accordian-btn")];
    const panels = [...element.querySelectorAll(".guide-tabs")];
    const cells = [];
    panels.forEach((panel, index) => {
      const button = buttons[index];
      const label = button ? (button.querySelector(".guide-accord-text") || button).textContent.trim() : "";
      const titleFrag = document.createDocumentFragment();
      if (label) {
        titleFrag.appendChild(document.createComment(" field:title "));
        titleFrag.appendChild(document.createTextNode(label));
      }
      const contentFrag = document.createDocumentFragment();
      const img = panel.querySelector(".guide-video-box img, img.guide-bgimg, img");
      if (img) {
        contentFrag.appendChild(document.createComment(" field:content_image "));
        contentFrag.appendChild(img);
      }
      const richNodes = [];
      const steps = [...panel.querySelectorAll(".guide-step-li")];
      if (steps.length) {
        const ol = document.createElement("ol");
        steps.forEach((step) => {
          const desc = step.querySelector(".guide-step-description") || step;
          const text = desc.textContent.trim();
          if (!text) return;
          const li = document.createElement("li");
          li.textContent = text;
          ol.appendChild(li);
        });
        if (ol.children.length) richNodes.push(ol);
      }
      [...panel.querySelectorAll(".guide-btn-box a[href], a.know-more-btn[href]")].forEach((link) => {
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = link.getAttribute("href");
        a.textContent = link.textContent.trim();
        p.appendChild(a);
        richNodes.push(p);
      });
      if (richNodes.length) {
        contentFrag.appendChild(document.createComment(" field:content_richtext "));
        richNodes.forEach((n) => contentFrag.appendChild(n));
      }
      cells.push([titleFrag, contentFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-guide", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-icon-link.js
  function parse13(element, { document }) {
    const wrapper = element.parentElement;
    if (wrapper) {
      wrapper.querySelectorAll(":scope > .headingBox .filterBox").forEach((f) => f.remove());
    }
    const items = [...element.querySelectorAll(".fixcardBox")].filter((box) => !box.classList.contains("slick-cloned") && !box.closest(".slick-cloned"));
    const cells = [];
    items.forEach((item) => {
      const imageFrag = document.createDocumentFragment();
      const img = item.querySelector("img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const link = item.querySelector("a[href]");
      const labelEl = item.querySelector(".cardHeading, p");
      const label = (labelEl ? labelEl.textContent : link ? link.textContent : "").trim();
      const textFrag = document.createDocumentFragment();
      if (label) {
        textFrag.appendChild(document.createComment(" field:text "));
        const p = document.createElement("p");
        const href = link && link.getAttribute("href");
        if (href && !href.startsWith("javascript")) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = label;
          p.appendChild(a);
        } else {
          p.textContent = label;
        }
        textFrag.appendChild(p);
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-icon-link", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-faq.js
  function parse14(element, { document }) {
    const wrapper = element.parentElement;
    const tabList = wrapper ? wrapper.querySelector(":scope > ul.faq-tabs") : null;
    const labels = tabList ? [...tabList.querySelectorAll(":scope > li")].map((li) => li.textContent.trim()) : [];
    if (tabList) tabList.remove();
    let panels = [...element.querySelectorAll(".faq-category-panel")];
    if (!panels.length) panels = [element];
    const cells = [];
    panels.forEach((panel, index) => {
      const label = labels[index] || panel.getAttribute("id") || "";
      panel.querySelectorAll(".accordian-card").forEach((card) => {
        const questionEl = card.querySelector(".accoridan-title, .faq-accrodian-btn h3, h3");
        const answerEl = card.querySelector(".accordian-description") || card.querySelector(".accordian-contant-box");
        const question = questionEl ? questionEl.textContent.trim() : "";
        const titleFrag = document.createDocumentFragment();
        if (label) {
          titleFrag.appendChild(document.createComment(" field:title "));
          titleFrag.appendChild(document.createTextNode(label));
        }
        const questionFrag = document.createDocumentFragment();
        if (question) {
          questionFrag.appendChild(document.createComment(" field:question "));
          questionFrag.appendChild(document.createTextNode(question));
        }
        const answerFrag = document.createDocumentFragment();
        if (answerEl) {
          const nodes = [...answerEl.children].filter((el) => el.textContent.trim() || el.querySelector("img"));
          if (nodes.length) {
            answerFrag.appendChild(document.createComment(" field:answer "));
            nodes.forEach((n) => answerFrag.appendChild(n));
          } else if (answerEl.textContent.trim()) {
            answerFrag.appendChild(document.createComment(" field:answer "));
            const p = document.createElement("p");
            p.textContent = answerEl.textContent.trim();
            answerFrag.appendChild(p);
          }
        }
        if (!question && !answerFrag.childNodes.length) return;
        cells.push([titleFrag, questionFrag, answerFrag]);
      });
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-faq", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-video.js
  function parse15(element, { document }) {
    const layout = element.closest(".videoLayout");
    const filterBar = layout ? layout.querySelector(".filters") : null;
    let label = "";
    if (filterBar) {
      const buttons = [...filterBar.querySelectorAll("button")];
      const active = buttons.find((b) => b.classList.contains("active")) || buttons[0];
      label = active ? active.textContent.trim() : "";
      filterBar.remove();
    }
    const tiles = [...element.querySelectorAll(".insuransesamjoBox")].filter((box) => !box.classList.contains("slick-cloned") && !box.closest(".slick-cloned"));
    const cells = [];
    tiles.forEach((tile, index) => {
      const titleFrag = document.createDocumentFragment();
      if (label && index === 0) {
        titleFrag.appendChild(document.createComment(" field:title "));
        titleFrag.appendChild(document.createTextNode(label));
      }
      const imageFrag = document.createDocumentFragment();
      const img = tile.querySelector("img.videoThumb, .insuransesamjoImg img, img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const textFrag = document.createDocumentFragment();
      const caption = tile.querySelector(".insuransesamjoHeading .cardHeading, .cardHeading, .insuransesamjoHeading");
      const link = tile.querySelector('a[href]:not([href^="javascript"])');
      if (caption && caption.textContent.trim()) {
        textFrag.appendChild(document.createComment(" field:text "));
        const p = document.createElement("p");
        if (link) {
          const a = document.createElement("a");
          a.href = link.getAttribute("href");
          a.textContent = caption.textContent.trim();
          p.appendChild(a);
        } else {
          p.textContent = caption.textContent.trim();
        }
        textFrag.appendChild(p);
      }
      cells.push([titleFrag, imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-video", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-product.js
  function notCloned(el) {
    return !el.closest(".slick-cloned");
  }
  function findHref(el, root) {
    const own = el.closest("a[href]");
    if (own && root.contains(own)) return own.getAttribute("href");
    const links = [...root.querySelectorAll("a[href]")];
    let found = null;
    links.forEach((a) => {
      if (a.compareDocumentPosition(el) & 4) found = a;
    });
    return found ? found.getAttribute("href") : null;
  }
  function parse16(element, { document }) {
    const infos = [...element.querySelectorAll(".claimprocessCardInfo")].filter(notCloned);
    const images = [...element.querySelectorAll(".claimprocessImg")].filter(notCloned);
    const cells = [];
    infos.forEach((info, index) => {
      const imageFrag = document.createDocumentFragment();
      const imgWrap = images[index];
      const img = imgWrap ? imgWrap.querySelector("img") : null;
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const title = info.querySelector("h3, .cardHeading");
      const lists = [...info.querySelectorAll("ul, ol")];
      const button = info.querySelector("button");
      const href = findHref(info, element);
      const textFrag = document.createDocumentFragment();
      if (title || lists.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (title) {
          const h3 = document.createElement("h3");
          h3.textContent = title.textContent.trim();
          textFrag.appendChild(h3);
        }
        lists.forEach((list) => {
          const ul = document.createElement("ul");
          list.querySelectorAll("li").forEach((li) => {
            const text = li.textContent.replace(/\s+/g, " ").trim();
            if (!text) return;
            const nli = document.createElement("li");
            nli.textContent = text;
            ul.appendChild(nli);
          });
          if (ul.children.length) textFrag.appendChild(ul);
        });
        if (href && !href.startsWith("javascript")) {
          const p = document.createElement("p");
          const a = document.createElement("a");
          a.href = href;
          a.textContent = button && button.textContent.trim() || title && title.textContent.trim() || href;
          p.appendChild(a);
          textFrag.appendChild(p);
        }
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-product", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/tabs-tools.js
  function parse17(element, { document }) {
    const layout = element.closest(".cardLayout");
    const filterList = layout ? layout.querySelector(".filterfixcardbtn") : null;
    let label = "";
    if (filterList) {
      const buttons = [...filterList.querySelectorAll("li")];
      const active = buttons.find((li) => li.classList.contains("active") || li.querySelector(".active")) || buttons[0];
      label = active ? active.textContent.trim() : "";
      const box = filterList.closest(".filterBox") || filterList;
      box.remove();
    }
    const tiles = [...element.querySelectorAll(".fixcardBox")].filter((box) => !box.classList.contains("slick-cloned") && !box.closest(".slick-cloned"));
    const cells = [];
    tiles.forEach((tile, index) => {
      const titleFrag = document.createDocumentFragment();
      if (label && index === 0) {
        titleFrag.appendChild(document.createComment(" field:title "));
        titleFrag.appendChild(document.createTextNode(label));
      }
      const imageFrag = document.createDocumentFragment();
      const img = tile.querySelector("img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        imageFrag.appendChild(img);
      }
      const link = tile.querySelector("a[href]");
      const labelEl = tile.querySelector(".cardHeading, p");
      const text = (labelEl ? labelEl.textContent : link ? link.textContent : "").trim();
      const textFrag = document.createDocumentFragment();
      if (text) {
        textFrag.appendChild(document.createComment(" field:text "));
        const p = document.createElement("p");
        const href = link && link.getAttribute("href");
        if (href && !href.startsWith("javascript")) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = text;
          p.appendChild(a);
        } else {
          p.textContent = text;
        }
        textFrag.appendChild(p);
      }
      cells.push([titleFrag, imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "tabs-tools", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/carousel-review.js
  function parse18(element, { document }) {
    const section = element.closest(".reviewCards");
    if (section) section.querySelectorAll(".headingBox .filterBox").forEach((f) => f.remove());
    const slides = [...element.querySelectorAll(".testimonialsBox")].filter((box) => !box.classList.contains("slick-cloned") && !box.closest(".slick-cloned"));
    const cells = [];
    slides.forEach((slide) => {
      const mediaFrag = document.createDocumentFragment();
      const img = slide.querySelector(".ispersonImg img, img");
      if (img) {
        mediaFrag.appendChild(document.createComment(" field:media_image "));
        mediaFrag.appendChild(img);
      }
      const nodes = [];
      const title = slide.querySelector(".testimonialsData .cardHeading");
      if (title && title.textContent.trim()) {
        const h3 = document.createElement("h3");
        h3.textContent = title.textContent.trim();
        nodes.push(h3);
      }
      const data = slide.querySelector(".testimonialsData");
      if (data) {
        [...data.querySelectorAll("p")].forEach((p) => {
          if (p === title || !p.textContent.trim()) return;
          const np = document.createElement("p");
          np.textContent = p.textContent.trim();
          nodes.push(np);
        });
      }
      const name = slide.querySelector(".cardPersonName");
      if (name && name.textContent.trim()) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = name.textContent.trim();
        p.appendChild(strong);
        nodes.push(p);
      }
      const city = slide.querySelector(".cardPersonLocation");
      if (city && city.textContent.trim()) {
        const p = document.createElement("p");
        p.textContent = city.textContent.trim();
        nodes.push(p);
      }
      const rating = slide.querySelector(".ratingStar");
      if (rating && rating.textContent.trim()) {
        const p = document.createElement("p");
        p.textContent = rating.textContent.trim();
        nodes.push(p);
      }
      const date = slide.querySelector(".dateBox");
      if (date && date.textContent.trim()) {
        const p = document.createElement("p");
        p.textContent = date.textContent.trim();
        nodes.push(p);
      }
      const contentFrag = document.createDocumentFragment();
      if (nodes.length) {
        contentFrag.appendChild(document.createComment(" field:content_text "));
        nodes.forEach((n) => contentFrag.appendChild(n));
      }
      cells.push([mediaFrag, contentFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "carousel-review", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/bajaj-cleanup.js
  var BEFORE_SELECTORS = [
    // global header (experience fragment wrapper + header element)
    ".experiencefragment:has(header.mainHeader)",
    ".header.aem-GridColumn",
    "header.mainHeader",
    "#toast",
    "#errortoast",
    // cookie banner
    "#gotrust-cookie-banner",
    // language switch popup, loaders
    ".popupSec",
    ".changeLangPopup",
    ".round-loader",
    // popups / modals (video popups etc.)
    ".popup-main-bg",
    // language toggle (EN / Hindi) in the Insurance Samjho video section
    ".videoLayout .toggle-container",
    // wishlist cart overlay
    ".wishlist_cart",
    ".closecart_popup",
    // slick carousel clones and controls
    ".slick-cloned",
    ".slick-dots",
    ".slick-arrow",
    ".slick-prev",
    ".slick-next",
    // sticky Get Quote bar (mobile/desktop variants)
    ".sticky-quote",
    ".stickyQuote",
    ".sticky-footer",
    ".stickyFooter",
    ".sticky-cta",
    ".mobile-sticky",
    // bottom marquee
    ".bottomMarquee",
    ".scrolling-text-container",
    // chatbot
    ".chatBot",
    ".chatboing",
    "#ymIframe",
    "#ymPluginDivContainerInitial",
    '[id^="ymDiv"]',
    'img[src*="yellowmessenger.com"]',
    // footer
    ".experiencefragment:has(footer.footerbody)",
    ".footer.aem-GridColumn",
    "footer.footerbody",
    // tracking iframes / pixels
    "iframe.aamIframeLoaded",
    'iframe[src*="demdex.net"]',
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="facebook.com/tr"]',
    "iframe:not([src])",
    'img[src*="facebook.com/tr"]',
    'img[width="1"][height="1"]',
    'img[src*="siteplug.com"]',
    // hidden inputs
    'input[type="hidden"]'
  ];
  var AFTER_SELECTORS = [
    "header",
    "footer",
    "nav",
    "script",
    "style",
    "noscript",
    "link",
    'iframe:not([src*="youtube"]):not([src*="vimeo"])',
    'input[type="hidden"]'
  ];
  var TRACKING_ATTRS = [
    "onclick",
    "data-sly-test",
    "data-sly-include",
    "data-cmp-link-accessibility-text",
    "data-cmp-link-accessibility-enabled",
    "data-cmp-data-layer-name",
    "data-cmp-data-layer"
  ];
  function removeComments(root) {
    const doc = root.ownerDocument || root;
    const walker = doc.createTreeWalker(
      root,
      128
      /* NodeFilter.SHOW_COMMENT */
    );
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach((c) => c.remove());
  }
  function removeInvalidShareImages(doc) {
    if (!doc || !doc.querySelectorAll) return;
    doc.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"], meta[property="twitter:image"]').forEach((m) => {
      const content = (m.getAttribute("content") || "").trim();
      let pathname = content;
      try {
        pathname = new URL(content, "https://www.bajajgeneralinsurance.com").pathname;
      } catch (e) {
      }
      if (!content || !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(pathname)) m.remove();
    });
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      removeInvalidShareImages(payload && payload.document);
      WebImporter.DOMUtils.remove(element, BEFORE_SELECTORS);
      WebImporter.DOMUtils.remove(element, ["script", "style", "noscript", "link"]);
      removeComments(element);
    }
    if (hookName === "afterTransform") {
      WebImporter.DOMUtils.remove(element, AFTER_SELECTORS);
      element.querySelectorAll("*").forEach((el) => {
        TRACKING_ATTRS.forEach((attr) => el.removeAttribute(attr));
        [...el.attributes].forEach((a) => {
          if (/^data-(track|gtm|analytics|layer)/i.test(a.name)) el.removeAttribute(a.name);
        });
      });
    }
  }

  // tools/importer/transformers/bajaj-sections.js
  var MARKER = "data-excat-section-id";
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
        const prevSels = Array.isArray(sections[i].selector) ? sections[i].selector : [sections[i].selector];
        if (prevSels.some((s) => s && s.replace(/:nth-of-type\(\d+\)\s*$/, "").trim() === base)) {
          ordinal += 1;
        }
      }
      let candidates = [];
      try {
        candidates = [...root.querySelectorAll(base)];
      } catch (e) {
        candidates = [];
      }
      candidates = candidates.filter((c) => !candidates.some((o) => o !== c && o.contains(c)));
      const el = candidates[ordinal];
      if (el && !used.has(el)) return el;
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections;
    if (!sections || sections.length < 2) return;
    const document = element.ownerDocument;
    if (hookName === "beforeTransform") {
      const used = /* @__PURE__ */ new Set();
      const resolved = sections.map((s, i) => {
        const el = resolveSection(element, s, i, sections, used);
        if (el) used.add(el);
        return el;
      });
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const el = resolved[i];
        if (!el || !el.parentNode) continue;
        const hr = document.createElement("hr");
        hr.setAttribute(MARKER, sections[i].id);
        if (i === 0) {
          if (!sections[i].style) continue;
          hr.setAttribute("data-excat-first", "true");
        }
        el.parentNode.insertBefore(hr, el);
      }
    }
    if (hookName === "afterTransform") {
      const markers = [...element.querySelectorAll(`hr[${MARKER}]`)];
      const byId = new Map(markers.map((hr) => [hr.getAttribute(MARKER), hr]));
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const start = byId.get(section.id);
        if (!start || !section.style) continue;
        const metadata = WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { style: section.style }
        });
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
        if (hr.hasAttribute("data-excat-first")) {
          hr.remove();
        } else {
          hr.removeAttribute(MARKER);
        }
      });
    }
  }

  // tools/importer/import-health-insurance-plans.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-product": parse,
    "accordion-features": parse2,
    "columns-text-image": parse3,
    "cards-big-number": parse4,
    "cards-text-grid": parse5,
    "table-bordered": parse6,
    "cards-numbered": parse7,
    "cards-plan": parse8,
    "cards-image": parse9,
    "columns-promo": parse10,
    "cards-accent": parse11,
    "tabs-guide": parse12,
    "cards-icon-link": parse13,
    "tabs-faq": parse14,
    "tabs-video": parse15,
    "cards-product": parse16,
    "tabs-tools": parse17,
    "carousel-review": parse18
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_health_insurance_plans_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_health_insurance_plans_exports);
})();
