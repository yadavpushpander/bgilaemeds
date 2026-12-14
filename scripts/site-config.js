/*
 * Site-wide values from the Bajaj team.
 * VAPT uses the DEV keys and Adobe Launch the UAT (development) build on every domain.
 * ENV ("prod" on the live domains and *.aem.live) only decides whether New Relic loads.
 */

const PROD_HOSTS = ['www.bajajgeneralinsurance.com', 'bajajgeneralinsurance.com'];

export function isProduction(hostname = window.location.hostname) {
  return PROD_HOSTS.includes(hostname) || hostname.endsWith('.aem.live');
}

export const ENV = isProduction() ? 'prod' : 'dev';

// Adobe Launch: UAT build
export const LAUNCH_URL = 'https://assets.adobedtm.com/e46a503b2bb2/415aac88fda9/launch-bee0c0adbc79-development.min.js';

// VAPT globals (DEV values), same names as the live site, set before any block runs
window.demoresource = 'A1B2C3D4E5F6G7H8_2baadb1f-280e-4d93-9105-77873e6d1687';
window.USER_DATA_KEY = 'tcl-pgs000000000|2baadb1f-280e-4d93-9105-77873e6d1687';
window.USER_DATA_IV = 'tcl-pgs000000000|2baadb1f-280e-4d93-9105-77873e6d1687';
