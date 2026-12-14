---
'@finos/legend-art': patch
---

Add `useIsPhoneViewport`, `useIsCompactViewport` and `useIsCoarsePointerDevice`, which report the device whether or not the responsive layout is enabled, and build `useIsPhoneLayout`, `useIsCompactLayout` and `useIsCoarsePointer` on them. Add `useOpensAppRoutesInSameTab`, true on the compact layout and on touch devices, where a new tab would start without the sign-in kept in this tab's session storage.
