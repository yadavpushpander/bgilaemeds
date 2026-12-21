import { getMetadata } from './aem.js';

const PROD_HOSTS = ['www.bajajgeneralinsurance.com', 'bajajgeneralinsurance.com'];

export function isProduction(hostname = window.location.hostname) {
  return PROD_HOSTS.includes(hostname) || hostname.endsWith('.aem.live');
}

export const ENV = isProduction() ? 'prod' : 'dev';

function getLaunchUrl() {
  const value = getMetadata('launch-script').trim();
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.host === 'assets.adobedtm.com' ? url.href : '';
  } catch {
    return '';
  }
}

export const LAUNCH_URL = getLaunchUrl();

// Read only the expected string assignments. Never execute the metadata as JavaScript.
function initVapt() {
  // Some AEM pages omit the final IV quote. Only repair a trailing token value.
  const source = getMetadata('vapt-script').trim().replace(
    /(window\.USER_DATA_IV\s*=\s*"(?:[\w|-]|\\u[\da-fA-F]{4})+)$/,
    '$1"',
  );
  const assignment = /window\.(demoresource|USER_DATA_KEY|USER_DATA_IV)\s*=\s*("(?:[^"\\]|\\.)*")/g;
  const values = {};
  try {
    Array.from(source.matchAll(assignment)).forEach(([, key, value]) => {
      values[key] = JSON.parse(value);
    });
  } catch {
    return;
  }
  if (values.demoresource && values.USER_DATA_KEY && values.USER_DATA_IV) {
    Object.assign(window, values);
  }
}

initVapt();
