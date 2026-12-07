# cards-product

Custom **cards** block. Purpose: Product cards (illustration, heading, bullet list, CTA) in a slider.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: one row per product: image | H3, bulleted list, CTA link.

## Supported variations

Apply the **Product Card Carousel** style to the section that contains the block
for centered cards with arrow navigation. In Universal Editor, add a Title above
the **Cards Product** block. For each card, add an image and use the Text field
for an H3, descriptive copy, and one link per paragraph. Put the primary link
first and the secondary link second. The carousel shows one, two, or three cards
depending on the viewport and shows arrows when more cards are available.

## Universal Editor fields

- Content fields derived from the block's decorate contract.
- A separate `-item` model defines one repeated item.
