/*
 * Extra SEO tags from Page Properties (fields seo-*, published as <meta name="seo-...">),
 * turned into the standard tags in the head:
 *   seo-canonical     -> <link rel="canonical"> and og:url
 *   seo-og-type       -> og:type
 *   seo-og-site-name  -> og:site_name
 *   seo-og-image      -> og:image, og:image:secure_url and twitter:image
 *   seo-twitter-card  -> twitter:card
 *   seo-twitter-site  -> twitter:site
 *   seo-twitter-url   -> twitter:url
 * Empty fields leave the default tags unchanged.
 */

import { getMetadata } from './aem.js';

function setMeta(attr, key, value) {
  let meta = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attr, key);
    document.head.append(meta);
  }
  meta.content = value;
}

function setCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = href;
}

const FIELDS = {
  'seo-canonical': (v) => {
    setCanonical(v);
    setMeta('property', 'og:url', v);
  },
  'seo-og-type': (v) => setMeta('property', 'og:type', v),
  'seo-og-site-name': (v) => setMeta('property', 'og:site_name', v),
  'seo-og-image': (v) => {
    setMeta('property', 'og:image', v);
    setMeta('property', 'og:image:secure_url', v);
    setMeta('name', 'twitter:image', v);
  },
  'seo-twitter-card': (v) => setMeta('name', 'twitter:card', v),
  'seo-twitter-site': (v) => setMeta('name', 'twitter:site', v),
  'seo-twitter-url': (v) => setMeta('name', 'twitter:url', v),
};

export default function applySeoMeta() {
  Object.entries(FIELDS).forEach(([name, apply]) => {
    const value = getMetadata(name);
    if (value) apply(value);
    document.head.querySelector(`meta[name="${name}"]`)?.remove();
  });
}
