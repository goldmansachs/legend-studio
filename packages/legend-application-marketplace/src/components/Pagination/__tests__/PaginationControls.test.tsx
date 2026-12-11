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

import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LegendStyleProvider } from '@finos/legend-art';
import { unitTest } from '@finos/legend-shared/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { PaginationControls } from '../PaginationControls.js';

const PHONE_WIDTH = 375;
const DESKTOP_WIDTH = 1280;

afterEach(() => {
  act(() => setViewportWidth(1024));
});

const renderPagination = (options: {
  viewportWidth: number;
  enableResponsiveLayout: boolean;
}) => {
  setViewportWidth(options.viewportWidth);
  const onPageChange = jest.fn();
  render(
    <LegendStyleProvider
      enableResponsiveLayout={options.enableResponsiveLayout}
    >
      <PaginationControls
        totalItems={240}
        itemsPerPage={12}
        page={10}
        onPageChange={onPageChange}
        onItemsPerPageChange={jest.fn()}
      />
    </LegendStyleProvider>,
  );
  return { onPageChange };
};

const getPageButtonLabels = (): string[] =>
  screen
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? '')
    .filter((label) => /page/u.test(label));

describe(unitTest('PaginationControls'), () => {
  test('offers the page size and first and last page buttons on desktop', () => {
    renderPagination({
      viewportWidth: DESKTOP_WIDTH,
      enableResponsiveLayout: true,
    });

    expect(screen.getByText('Items per page:')).toBeDefined();
    expect(screen.getByLabelText('Go to first page')).toBeDefined();
    expect(screen.getByLabelText('Go to last page')).toBeDefined();
    expect(screen.getByLabelText('Go to page 9')).toBeDefined();
    expect(screen.getByLabelText('Go to page 2')).toBeDefined();
  });

  test('keeps the desktop controls on a phone while the responsive layout is off', () => {
    renderPagination({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: false,
    });

    expect(screen.getByText('Items per page:')).toBeDefined();
    expect(screen.getByLabelText('Go to first page')).toBeDefined();
  });

  test('shows only the current, first and last pages and no page size on a phone', () => {
    const { onPageChange } = renderPagination({
      viewportWidth: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    expect(screen.queryByText('Items per page:')).toBeNull();
    expect(getPageButtonLabels()).toEqual([
      'Go to previous page',
      'Go to page 1',
      'page 10',
      'Go to page 20',
      'Go to next page',
    ]);

    fireEvent.click(screen.getByLabelText('Go to next page'));
    expect(onPageChange).toHaveBeenCalledWith(11);
  });
});
