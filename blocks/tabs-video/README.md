# tabs-video

Custom **tabs** block. Purpose: Video tabs (Health, Home, Cyber) with portrait thumbnails in a slider.

## Authoring (Document Authoring)

Model: `collection`

Repeating rows — one row per item. Each item has a tab label, poster image, caption and optional fourth cell for the video URL. The video link can also be included in the caption. Rows with the same (or an empty) tab label share a panel.

Optional popup overrides can be added as two-cell rows with `consent-heading`, `consent-message`, `consent-accept-label`, or `consent-settings-label` in the first cell and the desired text in the second.

## Supported variations

No variations.

## Universal Editor fields

- Select the parent **Tabs Video** block to edit the consent popup heading, message, Accept and load label, and Cookie settings label. Blank fields use the default copy.
- YouTube loads after the visitor grants functional consent through GoTrust. Saved functional consent opens the player directly.
- Add **Tabs Video** inside a section, then add a **Tabs Video Item** inside the block. Select the item to edit its tab label, poster image, alt text, caption, and **Video URL**.

## English / Hindi (EN / अ toggle)

- Each **Tabs Video Item** has a **Language** field: English (default) or Hindi. In Document Authoring, add `hi` as the row's last cell.
- Hindi items are authored separately (their own tab labels, posters, captions and video URLs); nothing is translated.
- When the block has at least one Hindi item, an EN / अ toggle appears next to the section's View All link (or above the tabs if there is none) and switches between the English and Hindi tabs. With only English items, no toggle shows.
