---
'@finos/legend-application-marketplace': patch
---

Move the header page selection (`isSelectedPage`/`selectPage`) into `LegendMarketplaceHeaderHelper` and the theme switch into `toggleMarketplaceColorTheme`, and share the header tab badge styles through the `marketplacePillBadge` mixin, so other header surfaces can reuse them. Behaviour is unchanged.
