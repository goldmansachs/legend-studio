---
'@finos/legend-application-marketplace': patch
---

The Lakehouse Access, data field, Data APIs and intelligence catalog search pages use `ResponsiveFiltersLayout`, behind `TEMPORARY__enableResponsiveLayout`. Nothing changes while the option is off, and desktop markup and class names are unchanged. When it is on:

- below 900px, these pages replace the filters sidebar with the 44px "Filters" button and bottom sheet the DataSpaces page uses; the intelligence catalog button counts only its vendor filters, since its search text lives in the page search bar
- the agents view of the intelligence catalog, which has no filters, shows neither the sidebar nor the button
- on touch screens, filter rows, taxonomy rows and their expand buttons, "Show more" and "Clear all" are at least 44px tall, and taxonomy children are indented to match
