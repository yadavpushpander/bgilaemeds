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

Tracking starts on every page that loads the site entry script, regardless of
hostname or path. The TSD page name remains `health-insurance-plans-new`.
The head module queues `allPageView` and `pageLoad` before DOMContentLoaded.
Adobe Launch uses the existing `launch-script` metadata and consent loader.
Console output is enabled in all environments and omits user details other
than login status, link destinations and quote fields.

Set `product-id` and `product-name` page metadata for the product context.
The session supplies the user ID and any available login method, profile
completion and category or user segment. Missing fields use empty strings.
Values use the casing of the tagging specification (UAT audit, 28 December 2026),
or of the authored copy where the specification is dynamic. Buttons and tabs
without a destination send the page URL, without its query string, as
`linkhref`. The hero Get Quote link sends `getQuote`.

The quote form tracks field focus and successful submission. The quote service
must return `encryptedMobileNumber` and `referenceId` for these fields to be
populated. The mock only returns acceptance. Never substitute the raw mobile
number or the redirect payload. Wishlist and video events measure add and
play clicks. For Tools links, the position includes the selected tab as shown
in slide 35's examples. Guide positions use “and” consistently across slides
19–21.

To check events, filter the browser console by `[Health Analytics]` and
inspect `window.adobeDataLayer` for the complete payloads.
