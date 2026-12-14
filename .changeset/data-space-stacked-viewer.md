---
'@finos/legend-extension-dsl-diagram': patch
'@finos/legend-extension-dsl-data-space': patch
---

While `TEMPORARY__enableResponsiveLayout` is enabled, the data space viewer stacks on compact screens with touch-sized controls, and `DiagramViewer` shows a placeholder instead of the diagram canvas. In every application, the quick start and diagram anchor links and the activity bar items are named for assistive technology, the current activity bar item has `aria-current`, section navigation lands on the section when the header scrolls with the page, and the diagram tool shortcuts do nothing until the canvas is mounted.
