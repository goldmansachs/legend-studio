---
'@finos/legend-art': patch
---

Add `InfoHint`, an info icon whose details show in a tooltip on fine pointers and, while the responsive layout is enabled on a coarse pointer, behind a 44 px toggle (`aria-expanded`), as plain text (`InfoHintTouchDisplay.INLINE`) or not at all (`InfoHintTouchDisplay.NONE`). Nothing changes for an application until it renders the component.
