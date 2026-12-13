---
'@finos/legend-application-marketplace': patch
---

Add "Sign out" to the compact navigation drawer of the opt-in responsive layout (`TEMPORARY__enableResponsiveLayout`), for signed-in users. It clears the access token and its cookie, marks the browser tab as signed out, then ends the session at the identity provider. When the identity provider does not redirect (for example, it has no end session endpoint), it logs a warning with the reason, removes the local user, warns that the identity provider session may still be active and goes to the home page.

While a tab is marked as signed out, protected pages show a "You are signed out" page with a "Sign in" button instead of starting a sign in on their own, so a single sign-on session does not sign the user straight back in; the mark lasts until the user signs in again or closes the tab. Desktop layouts keep their current behaviour and have no sign out yet.
