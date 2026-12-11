---
'@finos/legend-application-marketplace': patch
---

Move the "My Pending Requests" and "My Closed Requests" grid values into `EntitlementsUtils` helpers so phone cards can share them: the type, date created and its sorting, consumer type, target users, requester, data product, access point group and business justification getters, the requester cell renderer, and each dashboard's state value. Contract values reuse the `getAccessRequest*` helpers, and `getSelectedRowId` delegates to the new `getEntitlementsRowId`. The consumer type cell uses the shared `ConsumerTypeRenderer`: on fine pointers it shows the same tooltip icon as before, and while the responsive layout is enabled on a coarse pointer it drops the hover-only icon, as the approvals grid does, since tapping the row opens the viewer that shows the details. With the responsive layout off, the grids render as before.
