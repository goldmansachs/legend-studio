---
'@finos/legend-application-marketplace': patch
---

Move the "My Approvals" target user cell renderer into `EntitlementsUtils` as `PendingTaskTargetUserRenderer`, the grid's date created, consumer type, target user, requester, data product, access point group and business justification values into `EntitlementsUtils` helpers (`getAccessRequest*`, `getPendingTaskTargetUser`) that its column getters and sorting call, with the target user cell and its value sharing one fallback from the task's own user to its contract's consumer scope, and the opening of a task's access request viewer into its own function, so the phone cards can show the same values and open the same viewer. No behaviour change.
