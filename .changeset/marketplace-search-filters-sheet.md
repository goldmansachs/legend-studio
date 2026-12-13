---
'@finos/legend-application-marketplace': patch
---

Filters bottom sheet for the DataSpaces search page, behind `TEMPORARY__enableResponsiveLayout`. Nothing changes while the option is off, and desktop markup and class names are unchanged. When it is on:

- below 900px, the DataSpaces page replaces the filters sidebar with a 44px "Filters" button above the results; it opens the same filters panel in a bottom sheet (`role="dialog"`) that closes on "Show results", a swipe down, a tap on the backdrop or Escape
- the button is named "Filters (applied)" and shows a dot while any filter in the sheet is set (the search text does not count); it has `aria-haspopup`, `aria-expanded` and `aria-controls`
- the sheet rises above the on-screen keyboard (`--legend-keyboard-inset`), so a focused filter field and the "Show results" footer stay visible
- the filters panel stays mounted while the sheet is closed, so expanded taxonomy branches and typed filter text are still there when it reopens
- producer search, which has no filters, shows neither the sidebar nor the button
- below 900px, the Lakehouse search results area stacks in one column with less padding

Exports `ResponsiveFiltersLayout`, the package's first UI export, so that plugins can lay out their own search pages the same way; it lives here because it emits the Marketplace search results class names.
