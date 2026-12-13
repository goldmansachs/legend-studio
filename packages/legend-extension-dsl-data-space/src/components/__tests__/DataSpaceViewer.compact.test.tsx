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
import { act, render, screen } from '@testing-library/react';
import { ApplicationStoreProvider } from '@finos/legend-application';
import { LegendStyleProvider } from '@finos/legend-art';
import { integrationTest } from '@finos/legend-shared/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { DataSpaceViewer } from '../DataSpaceViewer.js';
import { TEST__getDataSpaceViewerState } from '../__test-utils__/DataSpaceViewerTestUtils.js';
import TEST_DATA__diagram from './TEST_DATA__DataSpaceViewer__Diagram.json' with { type: 'json' };
import type { DataSpaceViewerState } from '../../stores/DataSpaceViewerState.js';
import { DATA_SPACE_VIEWER_ACTIVITY_MODE } from '../../stores/DataSpaceViewerNavigation.js';
import { DSL_DATA_SPACE_LEGEND_APPLICATION_COMMAND_KEY } from '../../__lib__/DSL_DataSpace_LegendApplicationCommand.js';

Object.defineProperty(window, 'IntersectionObserver', {
  writable: true,
  configurable: true,
  value: jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  })),
});

const PHONE_WIDTH = 390;
const TABLET_PORTRAIT_WIDTH = 810;
const DESKTOP_WIDTH = 1024;
const DIAGRAM_PLACEHOLDER = 'Diagrams are available on larger screens';
const DIAGRAM_CANVAS_SELECTOR = '.data-space__viewer__diagram-viewer__canvas';

const renderDataSpaceViewer = async (options: {
  width: number;
  enableResponsiveLayout: boolean;
}): Promise<DataSpaceViewerState> => {
  setViewportWidth(options.width);
  const { viewerState, applicationStore } =
    await TEST__getDataSpaceViewerState(TEST_DATA__diagram);
  await act(async () => {
    render(
      <ApplicationStoreProvider store={applicationStore}>
        <LegendStyleProvider
          enableResponsiveLayout={options.enableResponsiveLayout}
        >
          <DataSpaceViewer dataSpaceViewerState={viewerState} />
        </LegendStyleProvider>
      </ApplicationStoreProvider>,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await screen.findByText('Sample TDS Executable');
  return viewerState;
};

const getPinnedHeaderLabels = (): string[] =>
  Array.from(
    document.querySelectorAll(
      '.ag-pinned-left-header .ag-header-cell .ag-header-cell-text',
    ),
    (label) => label.textContent,
  ).filter((label) => label !== null);

describe(integrationTest('DataSpaceViewer on a compact screen'), () => {
  afterEach(() => {
    act(() => setViewportWidth(DESKTOP_WIDTH));
  });

  test('shows a diagram placeholder instead of the canvas and pins the first quick start column, on a phone with the responsive layout', async () => {
    await renderDataSpaceViewer({
      width: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    screen.getByText(DIAGRAM_PLACEHOLDER);
    expect(document.querySelector(DIAGRAM_CANVAS_SELECTOR)).toBeNull();
    expect(getPinnedHeaderLabels()).toEqual(['Column  (1)']);
  });

  test('ignores the diagram tool shortcuts while the placeholder replaces the canvas', async () => {
    const viewerState = await renderDataSpaceViewer({
      width: TABLET_PORTRAIT_WIDTH,
      enableResponsiveLayout: true,
    });
    act(() =>
      viewerState.setCurrentActivity(
        DATA_SPACE_VIEWER_ACTIVITY_MODE.DIAGRAM_VIEWER,
      ),
    );

    expect(
      viewerState.applicationStore.commandService.runCommand(
        DSL_DATA_SPACE_LEGEND_APPLICATION_COMMAND_KEY.RECENTER_DIAGRAM,
      ),
    ).toBe(false);
  });

  test('shows a diagram placeholder and pins no column, on a tablet in portrait with the responsive layout', async () => {
    await renderDataSpaceViewer({
      width: TABLET_PORTRAIT_WIDTH,
      enableResponsiveLayout: true,
    });

    screen.getByText(DIAGRAM_PLACEHOLDER);
    expect(document.querySelector(DIAGRAM_CANVAS_SELECTOR)).toBeNull();
    expect(getPinnedHeaderLabels()).toEqual([]);
  });

  test('names the activity bar items, marks the current one and lets the keyboard reach them, with the responsive layout', async () => {
    await renderDataSpaceViewer({
      width: PHONE_WIDTH,
      enableResponsiveLayout: true,
    });

    const supportItem = screen.getByRole('button', { name: 'Support' });
    expect(supportItem.getAttribute('tabindex')).toBeNull();
    expect(supportItem.getAttribute('aria-current')).toBeNull();
    act(() => supportItem.click());
    expect(supportItem.getAttribute('aria-current')).toBe('true');
  });

  test('keeps the activity bar items out of the tab order without the responsive layout', async () => {
    await renderDataSpaceViewer({
      width: DESKTOP_WIDTH,
      enableResponsiveLayout: false,
    });

    expect(
      screen.getByRole('button', { name: 'Support' }).getAttribute('tabindex'),
    ).toBe('-1');
  });

  test('mounts the diagram canvas and pins no column, on a phone without the responsive layout', async () => {
    await renderDataSpaceViewer({
      width: PHONE_WIDTH,
      enableResponsiveLayout: false,
    });

    expect(screen.queryByText(DIAGRAM_PLACEHOLDER)).toBeNull();
    expect(document.querySelector(DIAGRAM_CANVAS_SELECTOR)).not.toBeNull();
    expect(getPinnedHeaderLabels()).toEqual([]);
  });
});
