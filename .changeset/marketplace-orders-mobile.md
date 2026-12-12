---
'@finos/legend-application-marketplace': patch
---

Lay out the Your Orders page for the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`). Nothing changes while the flag is off, or at 900px and wider. Below 900px with the flag on, the page applies the rules it already uses at 768px and below (stacked title and search, full-width search field, tighter padding and summary gaps) and fills the dynamic viewport height. Below 600px with the flag on, the order progress tracker is a vertical stepper, the cancel order dialog opens full screen, the In Progress and Completed tabs share the width with a smaller font, the Track Order and Cancel Order buttons move onto their own row, the closure details stack each label above its value, and the advanced search popover fits the screen width. On touch screens with the flag on, the copy order ID, Track Order, Cancel Order, Expand All, Collapse All and pagination buttons get a 44px tap area.
