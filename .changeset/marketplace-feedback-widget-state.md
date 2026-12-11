---
'@finos/legend-application-marketplace': patch
---

The open state of the feedback panel moves from `FeedbackWidget` component state to `LegendMarketplaceBaseStore` (`isFeedbackWidgetOpen`, `setFeedbackWidgetOpen`), so other components can open the panel. The panel behaves as before.
