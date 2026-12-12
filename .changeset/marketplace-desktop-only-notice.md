---
'@finos/legend-application-marketplace': patch
---

Add `DesktopOnlyNotice` for the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`). Nothing changes while the flag is off, or at 600px and wider. Below 600px with the flag on, the Lakehouse admin, Subscriptions and Data APIs pages show a dismissible note that the page is designed for larger screens; dismissing it is saved in the `marketplace.desktop-only-notice.dismissed` setting and hides the note on every one of those pages. Its close button is named "Dismiss notice" and has a 44px tap area on touch screens. Below 900px with the flag on, the Lakehouse admin tabs scroll sideways, with scroll buttons, instead of overflowing the screen.
