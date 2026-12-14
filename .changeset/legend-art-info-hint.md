---
'@finos/legend-art': patch
---

Add `InfoHint`, an info icon whose details show in a tooltip on fine pointers and, while the responsive layout is enabled on a coarse pointer, behind a 44 px toggle (`aria-expanded`), as plain text (`InfoHintTouchDisplay.INLINE`) or not at all (`InfoHintTouchDisplay.NONE`). On fine pointers the icon takes keyboard focus, is named by `label` and describes itself with the details, so the tooltip opens on focus as well as on hover. Nothing changes for an application until it renders the component.
