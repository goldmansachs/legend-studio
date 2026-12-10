---
'@finos/legend-application': patch
---

`ApplicationFrameworkProvider`, `ApplicationComponentFrameworkProvider` and `SimpleApplicationComponentFrameworkProvider` accept an opt-in `enableResponsiveLayout` prop and pass it to `LegendStyleProvider`, which enables the responsive layout from `@finos/legend-art`. Nothing changes unless an application sets it.
