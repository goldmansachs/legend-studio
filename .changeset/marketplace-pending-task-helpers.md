---
'@finos/legend-application-marketplace': patch
---

Move the "My Approvals" target user cell renderer and access point group label into `EntitlementsUtils` (`PendingTaskTargetUserRenderer`, `getPendingTaskAccessPointGroup`), and the opening of a task's access request viewer into its own function, so the phone cards can show the same values and open the same viewer. No behaviour change.
