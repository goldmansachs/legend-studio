---
'@finos/legend-application-marketplace': patch
---

Add `EntitlementsCardList`, which renders the rows of an entitlements grid as cards on phones, in the theme's colours: each card shows a title, a subtitle, labelled fields and a Details button, and, when given a selection, a 44 px checkbox on coarse pointers plus a "Select all" checkbox, named after the list, that adds or removes the listed cards without touching the rest of the selection. A card's optional `accessibleDetail` joins its title and subtitle in the names of its checkbox and Details button, the list keeps its list role in Safari, and one always-present live region, named after the list, announces the loading message, the empty message or the number of cards as they change. The card types (`EntitlementsCard`, `EntitlementsCardField`, `EntitlementsCardSelection`) live in `EntitlementsUtils`. Nothing renders the list yet.
