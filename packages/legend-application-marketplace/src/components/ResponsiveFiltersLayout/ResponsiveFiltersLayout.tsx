/**
 * Copyright (c) 2026-present, Goldman Sachs
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useEffect, useId, useState } from 'react';
import { Button, SwipeableDrawer } from '@mui/material';
import { FilterIcon, useIsCompactLayout } from '@finos/legend-art';

/**
 * Search results with their filters in a sidebar, or on compact screens behind a
 * "Filters" button that opens them in a bottom sheet. Without filters, only results.
 */
export const ResponsiveFiltersLayout: React.FC<{
  filters?: React.ReactElement | undefined;
  hasActiveFilters?: boolean | undefined;
  children: React.ReactNode;
}> = ({ filters, hasActiveFilters = false, children }) => {
  const isCompact = useIsCompactLayout();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const sheetId = useId();

  useEffect(() => {
    if (!isCompact) {
      setIsSheetOpen(false);
    }
  }, [isCompact]);

  const openSheet = (): void => setIsSheetOpen(true);
  const closeSheet = (): void => setIsSheetOpen(false);

  return (
    <div className="marketplace-lakehouse-search-results__results-layout">
      {filters && !isCompact && (
        <div className="marketplace-lakehouse-search-results__sidebar">
          {filters}
        </div>
      )}
      {filters && isCompact && (
        <>
          <Button
            variant="outlined"
            className="legend-marketplace-responsive-filters__toggle"
            startIcon={<FilterIcon />}
            aria-label={hasActiveFilters ? 'Filters (applied)' : undefined}
            aria-haspopup="dialog"
            aria-expanded={isSheetOpen}
            aria-controls={isSheetOpen ? sheetId : undefined}
            onClick={openSheet}
          >
            Filters
            {hasActiveFilters && (
              <span
                className="legend-marketplace-responsive-filters__indicator"
                aria-hidden={true}
              />
            )}
          </Button>
          <SwipeableDrawer
            anchor="bottom"
            open={isSheetOpen}
            onOpen={openSheet}
            onClose={closeSheet}
            disableSwipeToOpen={true}
            slotProps={{
              paper: {
                id: sheetId,
                className: 'legend-marketplace-responsive-filters__sheet',
                role: 'dialog',
                'aria-modal': true,
                'aria-label': 'Filters',
              },
            }}
          >
            <div
              className="legend-marketplace-responsive-filters__handle"
              aria-hidden={true}
            />
            <div className="legend-marketplace-responsive-filters__body">
              {filters}
            </div>
            <div className="legend-marketplace-responsive-filters__footer">
              <Button
                variant="contained"
                className="legend-marketplace-responsive-filters__show-results-btn"
                onClick={closeSheet}
              >
                Show results
              </Button>
            </div>
          </SwipeableDrawer>
        </>
      )}
      <div className="marketplace-lakehouse-search-results__main-content">
        {children}
      </div>
    </div>
  );
};
