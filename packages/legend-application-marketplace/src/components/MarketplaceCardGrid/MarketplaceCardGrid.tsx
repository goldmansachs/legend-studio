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

import { Grid } from '@mui/material';

const MARKETPLACE_CARD_GRID_COLUMNS = { xs: 1, md: 2, lg: 3, xxl: 4 };

const MARKETPLACE_CARD_GRID_SPACING = { xs: 2, sm: 3, xxl: 4 };

/**
 * Tile grid shared by the marketplace card pages; each child is a `Grid` of `size={1}`.
 * One column below the `md` breakpoint, so cards keep their full width on phones.
 */
export const MarketplaceCardGrid = (props: {
  children: React.ReactNode;
}): React.ReactNode => (
  <Grid
    container={true}
    spacing={MARKETPLACE_CARD_GRID_SPACING}
    columns={MARKETPLACE_CARD_GRID_COLUMNS}
    className="marketplace-lakehouse-search-results__data-product-cards"
  >
    {props.children}
  </Grid>
);
