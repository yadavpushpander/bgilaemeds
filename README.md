# Your Project's Title...
Your project's description...

## Environments
- Preview: https://main--{repo}--{owner}.aem.page/
- Live: https://main--{repo}--{owner}.aem.live/

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on [www.aem.live](https://www.aem.live/docs/), more specifically:
1. [AEM Authoring](https://www.aem.live/docs/aem-authoring)
2. [Universal Editor Tutorial](https://www.aem.live/developer/ue-tutorial)
3. [Component Model Definitions](https://www.aem.live/developer/component-model-definitions)
4. [Authoring Path Mapping](https://www.aem.live/developer/authoring-path-mapping)

## Prerequisites

- nodejs 20 or newer
- AEM Cloud Service release 2026.4 or newer

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Health Insurance Plans analytics

The December 22, 2026 Health Insurance Plans TSD applies to paths ending in
`/health-insurance-plans-new`, including the local `.html` variant. On localhost and 127.0.0.1,
`/health-insurance-plans/comprehensive-health-insurance` uses the same tracking
and keeps the TSD page name. The head module
initializes `window.adobeDataLayer` before DOMContentLoaded. It queues
`allPageView` and `pageLoad` in that order. Adobe Launch uses the existing
`launch-script` metadata and consent loader. Other routes retain the existing
interaction-triggered Launch behavior.

Set `product-id` and `product-name` page metadata for the product context.
The session supplies the user ID and any available login method, profile
completion and category or user segment. Missing fields use empty strings.
Event names retain the specified casing. Descriptive values use lowercase.
IDs, URLs and encrypted values retain their original casing.

The quote form tracks field focus and successful submission. The quote service
must return `encryptedMobileNumber` and `referenceId` for these fields to be
populated. The mock only returns acceptance. Never substitute the raw mobile
number or the redirect payload. Wishlist and video events measure add and
play clicks. For Tools links, the position includes the selected tab as shown
in slide 35's examples. Guide positions use “and” consistently across slides
19–21.

For local checks, serve the repository root with
`python3 -m http.server 8127 --bind 127.0.0.1` and open
`http://127.0.0.1:8127/test/health-analytics.html`. The fixture checks the
data layer without loading Launch. In staging, verify the authored headings,
active tabs, configured Launch property, consent behavior and actual quote
response against the TSD before production validation.
