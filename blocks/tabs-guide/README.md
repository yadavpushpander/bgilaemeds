# tabs-guide

Custom **tabs** block. Purpose: Step-by-step guide tabs (buy, renew, claim, port) with video thumbnail, ordered steps and CTA.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item: one row per tab: tab label | panel content (optional heading, image/video thumbnail, rich text with intro, ordered list and CTA).

## Supported variations

Select **Coverage Grid** under **Options** on the Tabs Guide block for underlined
tabs and a responsive text grid. Add a section heading above the block, then
add one item per tab (for example, **What's Covered** and **What's Not Covered?**).
In each item's **Content** field, use a bulleted list with one entry per coverage
item. Start each entry with its title in bold, followed by a line break and its
description. You can also write each title as a bold paragraph or heading,
followed by its description in a separate paragraph. Leave the optional heading
and image fields empty for this layout.

## Universal Editor fields

- In a **Tabs Guide Item**, set **Image** to the poster and paste a YouTube URL or direct MP4/WebM URL into **Video Link**. The poster opens the player. With the field blank, existing standalone video links in **Content** still work.
- In the parent **Tabs Guide** block properties, optionally customize the YouTube consent popup heading, message, and button labels. Saved functional consent opens the YouTube player directly.
