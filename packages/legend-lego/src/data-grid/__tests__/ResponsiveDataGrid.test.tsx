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

import { afterEach, describe, expect, test } from '@jest/globals';
import { act, render, screen, waitFor } from '@testing-library/react';
import { LegendStyleProvider } from '@finos/legend-art';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { guaranteeNonNullable, noop } from '@finos/legend-shared';
import type { GridApi, GridReadyEvent } from 'ag-grid-community';
import { ResponsiveDataGrid } from '../ResponsiveDataGrid.js';

interface TestRow {
  name: string;
  type: string;
}

const PHONE_WIDTH = 390;
const PHONE_COLUMN_MIN_WIDTH = 140;
const DESKTOP_WIDTH = 1024;

const ROWS: TestRow[] = [{ name: 'id', type: 'Integer' }];

const TestGrid = (props: {
  enableResponsiveLayout: boolean;
  onGridReady: (event: GridReadyEvent<TestRow>) => void;
}): React.ReactNode => (
  <LegendStyleProvider enableResponsiveLayout={props.enableResponsiveLayout}>
    <ResponsiveDataGrid<TestRow>
      rowData={ROWS}
      columnDefs={[
        { headerName: 'Name', field: 'name' },
        { headerName: 'Type', field: 'type' },
      ]}
      onGridReady={props.onGridReady}
    />
  </LegendStyleProvider>
);

const renderGrid = async (enableResponsiveLayout: boolean): Promise<void> => {
  render(
    <TestGrid
      enableResponsiveLayout={enableResponsiveLayout}
      onGridReady={noop}
    />,
  );
  await screen.findByText('Integer');
};

const getPinnedHeaderLabels = (): string[] =>
  Array.from(
    document.querySelectorAll(
      '.ag-pinned-left-header .ag-header-cell .ag-header-cell-text',
    ),
    (label) => label.textContent,
  ).filter((label) => label !== null);

describe('ResponsiveDataGrid', () => {
  afterEach(() => {
    act(() => setViewportWidth(DESKTOP_WIDTH));
  });

  test('pins the first column and widens every column on a phone with the responsive layout', async () => {
    let gridApi: GridApi<TestRow> | undefined;
    setViewportWidth(PHONE_WIDTH);
    render(
      <TestGrid
        enableResponsiveLayout={true}
        onGridReady={(event) => {
          gridApi = event.api;
        }}
      />,
    );
    await screen.findByText('Integer');

    expect(getPinnedHeaderLabels()).toEqual(['Name']);
    expect(
      guaranteeNonNullable(gridApi, 'grid API not ready')
        .getColumn('type')
        ?.getColDef().minWidth,
    ).toBe(PHONE_COLUMN_MIN_WIDTH);
  });

  test('unpins the first column when the screen grows past the phone breakpoint', async () => {
    setViewportWidth(PHONE_WIDTH);
    await renderGrid(true);
    expect(getPinnedHeaderLabels()).toEqual(['Name']);

    act(() => setViewportWidth(DESKTOP_WIDTH));

    await waitFor(() => expect(getPinnedHeaderLabels()).toEqual([]));
  });

  test('keeps a column pinned from the grid when it re-renders on a larger screen', async () => {
    let gridApi: GridApi<TestRow> | undefined;
    const onGridReady = (event: GridReadyEvent<TestRow>): void => {
      gridApi = event.api;
    };
    const { rerender } = render(
      <TestGrid enableResponsiveLayout={true} onGridReady={onGridReady} />,
    );
    await screen.findByText('Integer');
    expect(getPinnedHeaderLabels()).toEqual([]);

    act(() => {
      guaranteeNonNullable(gridApi, 'grid API not ready').applyColumnState({
        state: [{ colId: 'name', pinned: 'left' }],
      });
    });
    await waitFor(() => expect(getPinnedHeaderLabels()).toEqual(['Name']));

    await act(async () => {
      rerender(
        <TestGrid enableResponsiveLayout={true} onGridReady={onGridReady} />,
      );
    });

    expect(getPinnedHeaderLabels()).toEqual(['Name']);
  });

  test('pins no column on a phone without the responsive layout', async () => {
    setViewportWidth(PHONE_WIDTH);
    await renderGrid(false);

    expect(getPinnedHeaderLabels()).toEqual([]);
  });
});
