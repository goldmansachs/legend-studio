---
'@finos/legend-application-marketplace': patch
---

Phone layout for the search results, behind `TEMPORARY__enableResponsiveLayout`. Nothing changes while the option is off. When it is on:

- below 600px, the DataSpaces and Lakehouse Access pages offer only the tile and list views: the grid toggle is hidden and a saved grid view is shown as a list, without changing the saved view mode or refetching
- below 600px, the pagination of every Marketplace page that uses it hides the page size selector and the first and last page buttons, and shows only the first, current and last page numbers; the controls stack in one column and the page buttons shrink from 56px to 44px so they fit one row from 360px wide; the "Showing … of … results" line wraps, centres and drops to a smaller font so long totals fit
- below 900px, the search bar takes the full width, the search block drops its 15rem minimum height, and the sort bar wraps with the search type tabs on their own row; the view, sort and filter controls on its right wrap too
- below 900px, data field results drop the column headers and stack each field as a card: name and type on the first row, then the description, data products and datasets, each cell labelled with its column name
- on touch screens, the view toggle buttons, the list view's info button, the data field "Show more" toggle and the data product and dataset chips are at least 44px, and the info button stays fully visible instead of appearing on hover
