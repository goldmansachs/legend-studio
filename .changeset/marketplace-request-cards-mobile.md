---
'@finos/legend-application-marketplace': patch
---

While the responsive layout is enabled on a phone (below 600 px), "My Pending Requests" and "My Closed Requests" show each contract or data request as a read-only card instead of a grid row, newest first as the grid sorts them (`getEntitlementsRowCards`): the data product, access point group, type, date created, consumer type (its details behind a 44 px toggle on coarse pointers), target users, requester, state (plus assignees for pending requests) and business justification, read through the same helpers as the grid, with a Details button, named after the target user too, or after the user count for a contract for several users, that opens the access request viewer. With the responsive layout off, or on a desktop, both dashboards render as before.
