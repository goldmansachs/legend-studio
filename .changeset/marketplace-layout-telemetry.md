---
'@finos/legend-application-marketplace': patch
---

Log a `marketplace.layout.detected` telemetry event once each time the application loads, after it finishes loading, whether or not the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`) is on. The event carries the layout the shell rendered (`phone` below 600px, `tablet` below 900px, otherwise `desktop`), the pointer it rendered for (`coarse` or `fine`), whether the responsive layout is enabled, and the Marketplace session event id; it carries no user agent, address or token. A reload logs the event again, so dashboards should dedupe by the telemetry sink's session or user tag rather than count events. With the flag off the layout is always `desktop` and the pointer `fine`, because the desktop layout is what renders. Nothing visible changes.
