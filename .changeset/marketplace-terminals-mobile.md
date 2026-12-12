---
'@finos/legend-application-marketplace': patch
---

Lay out the Terminals and Add-Ons page, its detail dialogs and the cart for the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`). Nothing changes while the flag is off. Below 900px with the flag on, the filter bar becomes a column: the target user search, the vendor selector (which wraps) and the action buttons stack instead of overlapping, and the target user input takes the remaining width; the cart footer keeps its buttons clear of the bottom safe area. Below 600px with the flag on, the banner and its search bar fit the screen, the result cards grow to fit their content instead of keeping a fixed square height, the results drop their side padding, and the order profile, owned terminal, mandatory add-ons and terminal selection dialogs open full screen. On touch screens with the flag on, the filter bar action buttons get a 44px tap area.
