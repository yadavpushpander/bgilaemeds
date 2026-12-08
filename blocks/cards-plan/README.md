# cards-plan

Custom **cards** block. Purpose: Plan cards (icon, title, check-list, CTA) in a slider on a gradient panel.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: one row per plan: icon | H3 title, optional emphasised badge paragraph (e.g. *BestSeller*), bulleted list, CTA link.

Cards with a product link get a wishlist heart. Guests see the login prompt from the header wishlist. For a signed-in session, saved plans are available from the header and stored in the current browser by user ID. The BGEN wishlist add endpoint and the server-side encryption contract are needed for account-wide sync.

## Supported variations

No variations.

## Universal Editor fields

- Content fields derived from the block's decorate contract.
- A separate `-item` model defines one repeated item.
