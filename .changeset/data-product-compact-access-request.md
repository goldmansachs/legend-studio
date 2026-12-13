---
'@finos/legend-extension-dsl-data-product': patch
'@finos/legend-application-marketplace': patch
---

The access request viewer's "Ordered For" consumer type uses the `InfoHint` toggle from legend-art, which expands the details on a row of their own below the "Ordered For" row. The subscription creator's contract options show the consumer details as plain text on coarse pointers, and its selected contract shows none, so no button sits inside the select. The access request viewer's close button is labelled "Close", and the Marketplace dialog close buttons get a 44 px hit area on coarse pointers. While the responsive layout is enabled on a phone (below 600 px), the access request viewer and its escalation dialogs open full screen, the timeline is one-sided with each step's title and links above its assignees or approval, its copy and escalate buttons get a 44 px hit area with 1.2 rem labels, and the "Ordered By" and "Ordered For" rows wrap. On desktop, the "Ordered For" label and its info icon render as before, and every application that does not enable the responsive layout renders as before.
