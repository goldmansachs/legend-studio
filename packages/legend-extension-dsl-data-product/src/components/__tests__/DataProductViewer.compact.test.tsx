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
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type * as LegendApplication from '@finos/legend-application';
import {
  mockEntitlementsSDLCDataProduct,
  mockSDLCDataProduct,
} from '../__test-utils__/TEST_DATA__LakehouseDataProducts.js';
import {
  MockedMonacoEditorAPI,
  MockedMonacoEditorInstance,
  MockedMonacoEditorModel,
} from '@finos/legend-lego/code-editor/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { setupLakehouseDataProductTest } from './DataProductViewerTestUtils.js';

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: Record<PropertyKey, unknown>;
  }>('@finos/legend-shared/test');
  return MOCK__reactOIDCContext;
});

jest.mock('swiper/react', () => ({
  Swiper: ({}) => <div></div>,
  SwiperSlide: ({}) => <div></div>,
}));

jest.mock('swiper/modules', () => ({
  Navigation: ({}) => <div></div>,
  Pagination: ({}) => <div></div>,
  Autoplay: ({}) => <div></div>,
}));

jest.mock('react-dnd', () => ({
  useDrop: () => [{ isOver: false }, jest.fn()],
  useDrag: () => [{}, jest.fn()],
}));

jest.mock('@finos/legend-application', () => ({
  ...jest.requireActual<typeof LegendApplication>('@finos/legend-application'),
  useApplicationStore: jest.fn().mockReturnValue({
    layoutService: {
      TEMPORARY__isLightColorThemeEnabled: true,
    },
    pluginManager: {
      getApplicationPlugins: jest.fn().mockReturnValue([]),
    },
  }),
}));

const PHONE_WIDTH = 390;
const DESKTOP_WIDTH = 1024;
const SQL_PLAYGROUND_HINT = 'The SQL playground works best on a larger screen.';
const DATACUBE_HINT = 'Datacube works best on a larger screen.';

const setUpViewer = async (options: {
  width: number;
  enableResponsiveLayout: boolean;
}): Promise<void> => {
  setViewportWidth(options.width);
  await setupLakehouseDataProductTest(
    mockSDLCDataProduct,
    mockEntitlementsSDLCDataProduct,
    [],
    [],
    undefined,
    undefined,
    { openDataCube: jest.fn() },
    undefined,
    undefined,
    options.enableResponsiveLayout,
  );
  await screen.findByText('Customer Demographics');
};

const openTab = async (name: string): Promise<void> => {
  const tab = await screen.findByRole('tab', { name });
  await act(async () => {
    fireEvent.click(tab);
  });
};

const getPinnedHeaderLabels = (): string[] =>
  Array.from(
    document.querySelectorAll(
      '.ag-pinned-left-header .ag-header-cell .ag-header-cell-text',
    ),
    (label) => label.textContent,
  ).filter((label) => label !== null);

describe('DataProductViewer on a compact screen', () => {
  beforeEach(() => {
    jest.spyOn(MockedMonacoEditorAPI, 'create').mockReturnValue({
      ...MockedMonacoEditorInstance,
      getValue: jest.fn().mockReturnValue(''),
    });
    jest
      .spyOn(MockedMonacoEditorAPI, 'createModel')
      .mockReturnValue(MockedMonacoEditorModel);
  });

  afterEach(() => {
    act(() => setViewportWidth(DESKTOP_WIDTH));
    jest.restoreAllMocks();
  });

  test('says the SQL playground and Datacube work best on a larger screen, on a phone with the responsive layout', async () => {
    await setUpViewer({ width: PHONE_WIDTH, enableResponsiveLayout: true });

    await openTab('SQL');
    expect(
      (await screen.findByText(SQL_PLAYGROUND_HINT)).getAttribute('role'),
    ).toBe('note');
    screen.getByRole('button', { name: 'Open SQL Playground' });

    await openTab('Datacube');
    await screen.findByText(DATACUBE_HINT);
    expect(screen.queryByText(SQL_PLAYGROUND_HINT)).toBeNull();
  });

  test('pins the column names of the column specifications, on a phone with the responsive layout', async () => {
    await setUpViewer({ width: PHONE_WIDTH, enableResponsiveLayout: true });

    await screen.findByText('2 columns');
    expect(getPinnedHeaderLabels()).toEqual(['Column Name']);
  });

  test('unpins the column names when the screen grows past the phone breakpoint, with the responsive layout', async () => {
    await setUpViewer({ width: PHONE_WIDTH, enableResponsiveLayout: true });
    await screen.findByText('2 columns');
    expect(getPinnedHeaderLabels()).toEqual(['Column Name']);

    act(() => setViewportWidth(DESKTOP_WIDTH));

    await waitFor(() => expect(getPinnedHeaderLabels()).toEqual([]));
  });

  test('shows no hint and pins no column on a phone without the responsive layout', async () => {
    await setUpViewer({ width: PHONE_WIDTH, enableResponsiveLayout: false });

    await screen.findByText('2 columns');
    expect(getPinnedHeaderLabels()).toEqual([]);

    await openTab('SQL');
    await screen.findByRole('button', { name: 'Open SQL Playground' });
    expect(screen.queryByText(SQL_PLAYGROUND_HINT)).toBeNull();
  });

  test('shows no hint and pins no column on a desktop with the responsive layout', async () => {
    await setUpViewer({ width: DESKTOP_WIDTH, enableResponsiveLayout: true });

    await screen.findByText('2 columns');
    expect(getPinnedHeaderLabels()).toEqual([]);

    await openTab('Datacube');
    await screen.findByText('Open in Datacube');
    expect(screen.queryByText(DATACUBE_HINT)).toBeNull();
  });
});
