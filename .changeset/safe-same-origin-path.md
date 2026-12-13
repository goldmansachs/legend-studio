---
'@finos/legend-shared': patch
---

Add `getSafeSameOriginPath`, which returns the path, search and hash of a URL only when it resolves to the given origin and `/` otherwise, so a redirect target taken from untrusted state, such as the OIDC sign-in state, cannot send the user to another site.
