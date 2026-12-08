# hero-product

Custom **hero** block. Purpose: Product page hero: eyebrow, H1 title, illustration and primary CTA.

## Authoring (Document Authoring)

Model: `standalone`

Use an illustration in the first row and the eyebrow, H1, and optional Get Quote link in the second row. Without a Get Quote link, the form appears below the headline and above the illustration. Include a link titled “Terms & Conditions” in the text to show it above Submit.

## Supported variations

No variations.

## Universal Editor fields

- Set **Get Quote link** to show the button, and use **Get Quote button label** to customize its text. Existing CTA links in the hero text still work.
- Leave the link blank and remove any existing CTA from the hero text to show the form.
- Add the optional Terms & Conditions link to **Hero text**.
- Set **Quote form redirect URL** in the Hero Product block properties.
- Use the **Quote form** fields in the same block to edit labels, placeholders, consent copy, the terms link label, the submit button, and submission messages. Empty fields use the default copy. The terms link label applies when a Terms & Conditions link has been authored in the hero text.
- For Document Authoring, append two-cell rows to the hero block with a `quote-*` field name in the first cell and the field value in the second.

The form requires name, PIN code, and consent. Mobile number is optional and must be valid when supplied. The mock API validates the submission in the browser. When a redirect URL is configured, a successful submission navigates to it with the temporary `data` query parameter. The parameter contains Base64-encoded UTF-8 JSON with `name`, `pincode`, `consent` (boolean), and `mobile` when supplied. Without a redirect URL, the form displays a test confirmation.

The query parameter name and payload keys are provisional until the Angular team supplies its contract. Base64 leaves the form data readable in the resulting URL.
