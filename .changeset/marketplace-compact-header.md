---
'@finos/legend-application-marketplace': patch
---

Add a compact header for the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`). Nothing changes while the flag is off, or at 900px and wider. Below 900px with the flag on:

- the page tabs are replaced by a menu button that opens a navigation drawer with the pages, a light/dark theme switch and "Send feedback"; choosing a page navigates and logs the header tab click as the tabs do
- the drawer is a dialog titled "Menu" with a close button, marks the current page with a side bar, shows keyboard focus, and closes when the layout leaves the compact width
- the header is 56px high plus the top safe area, which `--legend-marketplace-header-height` includes, reaches under the side safe areas, shrinks the logo and gives each header icon a 44px tap area; the menu button follows the light/dark theme; the theme toggle moves from the header into the drawer
- the floating feedback button is hidden, and the feedback panel opens from the drawer as a full-width panel at the bottom of the screen; closing it returns focus to the element that opened it
