---
'@finos/legend-application-marketplace': patch
---

Log a `marketplace.layout.detected` telemetry event once per session, after the application finishes loading, whether or not the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`) is on. The event carries the layout the shell rendered (`phone` below 600px, `tablet` below 900px, otherwise `desktop`), the pointer it rendered for (`coarse` or `fine`), whether the responsive layout is enabled, and the Marketplace session event id; it carries no user agent, address or token. With the flag off the layout is always `desktop` and the pointer `fine`, because the desktop layout is what renders. Nothing visible changes.
