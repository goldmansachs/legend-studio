---
'@finos/legend-application-marketplace': patch
---

Log a `marketplace.layout.detected` telemetry event once each time the application loads, after it finishes loading, whether or not the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`) is on. The event carries the device viewport (`phone` below 600px, `tablet` below 900px, otherwise `desktop`), its primary pointer (`coarse` or `fine`), whether the responsive layout is enabled, and the Marketplace session event id; it carries no user agent, address or token. A reload logs the event again, so dashboards should dedupe by the telemetry sink's session or user tag rather than count events. The viewport and pointer describe the device even with the flag off, when the desktop layout renders on every device. Nothing visible changes.
