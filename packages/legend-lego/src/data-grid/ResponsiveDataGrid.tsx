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

import {
  useIsPhoneLayout,
  useIsResponsiveLayoutEnabled,
} from '@finos/legend-art';
import type { ColDef } from 'ag-grid-community';
import type { AgGridReactProps } from 'ag-grid-react';
import { useMemo } from 'react';
import { DataGrid } from './DataGrid.js';

const PHONE_COLUMN_MIN_WIDTH = 140;

type ResponsiveDataGridProps<TData> = Omit<
  AgGridReactProps<TData>,
  'columnDefs'
> & {
  columnDefs: ColDef<TData>[];
};

/**
 * Pins the first column and widens every column on phones; elsewhere, sets the
 * first column's pin explicitly, since the grid keeps a pin left `undefined`.
 */
function adaptColumnDefsToLayout<TData>(
  columnDefs: ColDef<TData>[],
  isPhoneLayout: boolean,
): ColDef<TData>[] {
  return columnDefs.map((columnDef, index): ColDef<TData> => {
    if (!isPhoneLayout) {
      return index === 0
        ? { ...columnDef, pinned: columnDef.pinned ?? null }
        : columnDef;
    }
    const minWidth = Math.max(columnDef.minWidth ?? 0, PHONE_COLUMN_MIN_WIDTH);
    return index === 0
      ? { ...columnDef, minWidth, pinned: 'left' }
      : { ...columnDef, minWidth };
  });
}

/**
 * A data grid that, while the responsive layout is enabled, pins its first
 * column on phones and scrolls sideways instead of squeezing its columns.
 */
export function ResponsiveDataGrid<TData>(
  props: ResponsiveDataGridProps<TData>,
): React.ReactNode {
  const { columnDefs, ...gridProps } = props;
  const isResponsiveLayoutEnabled = useIsResponsiveLayoutEnabled();
  const isPhoneLayout = useIsPhoneLayout();
  const displayedColumnDefs = useMemo(
    () =>
      isResponsiveLayoutEnabled
        ? adaptColumnDefsToLayout(columnDefs, isPhoneLayout)
        : columnDefs,
    [isResponsiveLayoutEnabled, isPhoneLayout, columnDefs],
  );
  return <DataGrid {...gridProps} columnDefs={displayedColumnDefs} />;
}
