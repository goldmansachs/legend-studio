---
'@finos/legend-extension-dsl-diagram': patch
'@finos/legend-extension-dsl-data-space': patch
'@finos/legend-extension-dsl-data-product': patch
---

`@finos/legend-extension-dsl-data-product` exports `ProductViewerDataGrid`, the data grid that pins its first column on phones. While the responsive layout is enabled on a compact screen (below 900 px), `DiagramViewer` shows a "Diagrams are available on larger screens" placeholder instead of mounting the diagram canvas, in both the data product and the data space viewers. On a compact screen, the data space viewer drops its 80 rem minimum width and stacks: the activity bar becomes a top row that scrolls sideways, with 44 px items; the header scrolls with the page instead of floating over it and wraps; and the frame and content padding shrink. On a phone (below 600 px), the data space title wraps instead of being cut off, and the quick start column specifications grid pins its first column and keeps every column at least 140 px wide. On a coarse pointer, the quick start anchor links show without hovering. Every application that does not enable the responsive layout renders as before.
