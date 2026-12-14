---
'@finos/legend-application-marketplace': patch
---

Add the `TEMPORARY__enableResponsiveLayout` option (off by default) under `extensions.core`. Nothing changes while it is off. When it is on:

- the responsive layout from `@finos/legend-art` is enabled through `ApplicationFrameworkProvider`, which also sets the viewport meta tag
- below 900px, each page keeps its content inside the left, right and bottom safe areas, `.app` gets a `scroll-padding-top` of the header height and stops scrolling while a drawer or dialog is open, and notifications stay clear of the bottom and right safe areas
- on touch screens, form fields use at least a 16px font, overriding component font sizes, so iOS does not zoom in on focus
- below 600px, notifications span the screen width inside the safe areas, and their text wraps instead of being cut off
