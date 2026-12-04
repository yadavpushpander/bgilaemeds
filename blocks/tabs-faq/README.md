# tabs-faq

Custom **tabs** block. Purpose: FAQ tabs whose panels hold expandable question/answer items.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: one row per question: tab label | question | answer. Rows with the same (or an empty) tab label share a panel. Alternatively tab label | rich text where each question is a heading or bold-only paragraph.

## Supported variations

No variations.

## Universal Editor fields

- Content fields derived from the block's decorate contract.
- A separate `-item` model defines one repeated item.
