---
'@finos/legend-application-marketplace': patch
---

Add "Sign out" to the compact navigation drawer of the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`), for signed-in users. It clears the access token and its cookie, then ends the session at the identity provider; when the identity provider cannot redirect (for example, it has no end session endpoint), it logs a warning, removes the local user and goes to the home page.
