---
'@finos/legend-application-marketplace': patch
---

Show one card per row on the search results, Data APIs and Agents tile grids below 600px wide, where cards fell back to their content width instead of filling the row; the three grids now share one `MarketplaceCardGrid` component. Cap the minimum width of action alerts and of the data product card info popover to the viewport width minus 3.2rem, so they no longer overflow narrow screens.
