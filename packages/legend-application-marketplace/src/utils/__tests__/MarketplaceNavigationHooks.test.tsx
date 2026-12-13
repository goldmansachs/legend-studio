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
import { renderHook } from '@testing-library/react';
import { LegendStyleProvider } from '@finos/legend-art';
import {
  ApplicationStore,
  ApplicationStoreProvider,
} from '@finos/legend-application';
import { noop } from '@finos/legend-shared';
import { createSpy, unitTest } from '@finos/legend-shared/test';
import {
  resetViewport,
  setPointer,
  setViewportWidth,
} from '@finos/legend-dev-utils/jest/mockMatchMedia';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../../application/__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import { LegendMarketplacePluginManager } from '../../application/LegendMarketplacePluginManager.js';
import { useOpenMarketplaceRoute } from '../MarketplaceNavigationHooks.js';

const PHONE_WIDTH = 375;
const TABLET_WIDTH = 1024;
const DESKTOP_WIDTH = 1280;
const TEST_ROUTE = '/dataProduct/deployed/EXAMPLE/1';
const TEST_ADDRESS = `https://example.test${TEST_ROUTE}`;

const openRoute = (options: {
  enableResponsiveLayout: boolean;
  viewportWidth: number;
  pointer?: 'coarse' | 'fine';
}) => {
  setViewportWidth(options.viewportWidth);
  setPointer(options.pointer ?? 'fine');
  const applicationStore = new ApplicationStore(
    TEST__getTestLegendMarketplaceApplicationConfig(),
    LegendMarketplacePluginManager.create(),
  );
  const navigator = applicationStore.navigationService.navigator;
  const goToLocation = createSpy(navigator, 'goToLocation').mockImplementation(
    noop(),
  );
  const visitAddress = createSpy(navigator, 'visitAddress').mockImplementation(
    noop(),
  );
  createSpy(navigator, 'generateAddress').mockImplementation(
    (location) => `https://example.test${location}`,
  );
  const { result } = renderHook(() => useOpenMarketplaceRoute(), {
    wrapper: ({ children }) => (
      <ApplicationStoreProvider store={applicationStore}>
        <LegendStyleProvider
          enableResponsiveLayout={options.enableResponsiveLayout}
        >
          {children}
        </LegendStyleProvider>
      </ApplicationStoreProvider>
    ),
  });
  result.current(TEST_ROUTE);
  return { goToLocation, visitAddress };
};

afterEach(() => {
  resetViewport();
});

describe(unitTest('useOpenMarketplaceRoute'), () => {
  test('opens the route in this tab on a compact layout', () => {
    const { goToLocation, visitAddress } = openRoute({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
    });

    expect(goToLocation).toHaveBeenCalledWith(TEST_ROUTE);
    expect(visitAddress).not.toHaveBeenCalled();
  });

  test('opens the route in this tab on a touch tablet', () => {
    const { goToLocation, visitAddress } = openRoute({
      enableResponsiveLayout: true,
      viewportWidth: TABLET_WIDTH,
      pointer: 'coarse',
    });

    expect(goToLocation).toHaveBeenCalledWith(TEST_ROUTE);
    expect(visitAddress).not.toHaveBeenCalled();
  });

  test('opens the route in a new tab on a touch tablet while the responsive layout is off', () => {
    const { goToLocation, visitAddress } = openRoute({
      enableResponsiveLayout: false,
      viewportWidth: TABLET_WIDTH,
      pointer: 'coarse',
    });

    expect(visitAddress).toHaveBeenCalledWith(TEST_ADDRESS);
    expect(goToLocation).not.toHaveBeenCalled();
  });

  test('opens the route in a new tab on a wide layout', () => {
    const { goToLocation, visitAddress } = openRoute({
      enableResponsiveLayout: true,
      viewportWidth: DESKTOP_WIDTH,
    });

    expect(visitAddress).toHaveBeenCalledWith(TEST_ADDRESS);
    expect(goToLocation).not.toHaveBeenCalled();
  });

  test('opens the route in a new tab on a phone while the responsive layout is off', () => {
    const { goToLocation, visitAddress } = openRoute({
      enableResponsiveLayout: false,
      viewportWidth: PHONE_WIDTH,
    });

    expect(visitAddress).toHaveBeenCalledWith(TEST_ADDRESS);
    expect(goToLocation).not.toHaveBeenCalled();
  });
});
