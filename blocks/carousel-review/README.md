# carousel-review

Custom **carousel** block. Purpose: Customer review cards in a horizontal slider with progress bar.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: one row per review: avatar image | title, quotation, name, city, rating, date | optional tab label.

Set **Tab label** on each review in Universal Editor. Matching labels group reviews
in one carousel. For example, use Health on two reviews and Motor on a third to
create two tabs. Blank labels default to Health. The first label in authoring
order opens by default. A single tab stays visible.

## Supported variations

No variations.

## Universal Editor fields

- Content fields derived from the block's decorate contract.
- A separate `-item` model defines one repeated item.
