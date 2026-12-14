---
'@finos/legend-application-marketplace': patch
---

While `TEMPORARY__enableResponsiveLayout` is enabled, "My Approvals", "My Pending Requests" and "My Closed Requests" show as cards on phones, the approve and deny actions of the approvals dashboard and of the contract, workflow and Permit task pages follow the content in a bar that sticks to the bottom of the screen, the entitlements tabs scroll sideways on smaller screens, and the task and dialog close buttons get larger touch targets. The approvals and request grid values move into shared `EntitlementsUtils` helpers that both the grids and the cards read.
