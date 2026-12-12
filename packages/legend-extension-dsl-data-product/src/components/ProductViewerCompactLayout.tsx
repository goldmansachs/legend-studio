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

import { useIsPhoneLayout } from '@finos/legend-art';
import {
  DataGrid,
  type DataGridColumnDefinition,
} from '@finos/legend-lego/data-grid';
import { useMemo } from 'react';

const PHONE_GRID_COLUMN_MIN_WIDTH = 140;

type ProductViewerDataGridProps<TData> = Omit<
  Parameters<typeof DataGrid<TData>>[0],
  'columnDefs'
> & {
  columnDefs: DataGridColumnDefinition<TData>[];
};

function pinFirstColumn<TData>(
  columnDefs: DataGridColumnDefinition<TData>[],
): DataGridColumnDefinition<TData>[] {
  return columnDefs.map((columnDef, index) => {
    const minWidth = Math.max(
      columnDef.minWidth ?? 0,
      PHONE_GRID_COLUMN_MIN_WIDTH,
    );
    return index === 0
      ? { ...columnDef, minWidth, pinned: 'left' }
      : { ...columnDef, minWidth };
  });
}

/**
 * A data grid that, on phones, pins its first column and keeps every column
 * readable, so the grid scrolls sideways instead of squeezing its columns.
 */
export function ProductViewerDataGrid<TData>(
  props: ProductViewerDataGridProps<TData>,
): React.ReactNode {
  const { columnDefs, ...gridProps } = props;
  const isPhoneLayout = useIsPhoneLayout();
  const displayedColumnDefs = useMemo(
    () => (isPhoneLayout ? pinFirstColumn(columnDefs) : columnDefs),
    [isPhoneLayout, columnDefs],
  );
  return <DataGrid {...gridProps} columnDefs={displayedColumnDefs} />;
}

/**
 * A note shown on phones next to a tool that works best on a larger screen.
 */
export const ProductViewerDesktopHint: React.FC<{ message: string }> = (
  props,
) => {
  const isPhoneLayout = useIsPhoneLayout();
  return isPhoneLayout ? (
    <div className="data-product__viewer__desktop-hint" role="note">
      {props.message}
    </div>
  ) : null;
};
