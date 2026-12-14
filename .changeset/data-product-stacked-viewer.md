---
'@finos/legend-lego': patch
'@finos/legend-extension-dsl-data-product': patch
---

`@finos/legend-lego/data-grid` exports `ResponsiveDataGrid`, which pins its first column and scrolls sideways on phones, and while `TEMPORARY__enableResponsiveLayout` is enabled the data product viewer stacks on compact screens with touch-sized controls. In every application, the section anchor links are named "Copy link to section", and section navigation uses the new `BaseLayoutState.getWikiPageSectionScrollTop` so it lands on the section when the header scrolls with the page.
