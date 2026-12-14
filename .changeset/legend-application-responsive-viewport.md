---
'@finos/legend-application': patch
---

With `enableResponsiveLayout`, `ApplicationFrameworkProvider` sets the viewport meta tag to `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content` before the first paint, adding the tag if the page has none, so safe-area insets apply and the on-screen keyboard resizes the layout. Pinch zoom is never locked. Without the option, the tag is left as the page serves it.
