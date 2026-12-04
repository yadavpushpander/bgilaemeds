# tabs-tools

Custom **tabs** block. Purpose: Filter tabs (All, Health, Motor) over icon + linked label tool tiles in a slider.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: one row per tile: tab label | icon | linked label. Rows with the same (or an empty) tab label share a panel; repeat a tile under "All" to list it there too.

## Supported variations

No variations.

## Universal Editor fields

- Content fields derived from the block's decorate contract.
- A separate `-item` model defines one repeated item.
