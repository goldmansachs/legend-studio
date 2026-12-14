---
'@finos/legend-application-marketplace': patch
---

The open state of the feedback panel moves from `FeedbackWidget` component state to `LegendMarketplaceBaseStore` (`isFeedbackWidgetOpen`, `setFeedbackWidgetOpen`), so other components can open the panel. The panel behaves as before. On data product and data space pages, `FeedbackWidget` now renders nothing, instead of being hidden by a style rule, using the same route check as the compact navigation drawer.
