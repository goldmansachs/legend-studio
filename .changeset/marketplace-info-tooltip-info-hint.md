---
'@finos/legend-application-marketplace': patch
---

Render `LegendMarketplaceInfoTooltip` through the `InfoHint` component of `@finos/legend-art`, so the search mode and search overview info icons take keyboard focus and have an accessible name. It now takes a `label` and an optional `touchDisplay`; the search mode menu shows its details as plain text on touch screens while the responsive layout is enabled.
