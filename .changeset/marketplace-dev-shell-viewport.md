---
'@finos/legend-application-marketplace-deployment': patch
---

Allow pinch zoom in the Marketplace page shell by dropping `maximum-scale=1.0` and `user-scalable=no` from the viewport meta tag, and size the page body with `100dvh` (falling back to `100vh`) so it fits the visible area on mobile browsers. Without the zoom lock, iOS zooms in when a form field whose font is smaller than 16px gets focus, and the user zooms back out by pinching.
