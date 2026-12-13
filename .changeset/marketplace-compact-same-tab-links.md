---
'@finos/legend-application-marketplace': patch
'@finos/legend-extension-dsl-data-product': patch
---

With the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`) on, Marketplace links that used to open in a new tab now open in the same tab on the compact layout (below 900px) and on touch devices, because a new tab starts without the sign-in kept in this tab's session storage: data product cards on the Home page and on the search results pages, data products opened from the field search results that have no Query editor context, the data product suggestions of the search bar, the Admin item of the Help menu, and the links from the legacy data space viewer to other data products and data spaces. In the data access request viewer, task page and data product links on the same origin follow the same rule, while links to other sites, such as the external workflow task, still open in a new tab. Nothing changes while the flag is off, or at 900px and wider with a mouse.
