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

import { expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { Grid } from '@mui/material';
import { LegendStyleProvider } from '@finos/legend-art';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { MarketplaceCardGrid } from '../MarketplaceCardGrid.js';

test('lays the cards out in a single column at the smallest breakpoint', () => {
  render(
    <LegendStyleProvider>
      <MarketplaceCardGrid>
        <Grid size={1}>First card</Grid>
        <Grid size={1}>Second card</Grid>
      </MarketplaceCardGrid>
    </LegendStyleProvider>,
  );

  const grid = guaranteeNonNullable(
    screen.getByText('First card').parentElement,
  );

  expect(grid.classList).toContain(
    'marketplace-lakehouse-search-results__data-product-cards',
  );
  expect(screen.getByText('Second card').parentElement).toBe(grid);
  expect(getComputedStyle(grid).getPropertyValue('--Grid-columns')).toBe('1');
});
