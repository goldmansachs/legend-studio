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
import { act, screen, waitFor } from '@testing-library/react';
import { ApplicationStore } from '@finos/legend-application';
import { createSpy, unitTest } from '@finos/legend-shared/test';
import {
  setPointer,
  setViewportWidth,
} from '@finos/legend-dev-utils/jest/mockMatchMedia';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../../components/__test-utils__/LegendMarketplaceStoreTestUtils.js';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import { LegendMarketplacePluginManager } from '../LegendMarketplacePluginManager.js';
import { LEGEND_MARKETPLACE_APP_EVENT } from '../../__lib__/LegendMarketplaceAppEvent.js';

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: { useAuth: () => unknown };
  }>('@finos/legend-shared/test');
  const { createElement } = jest.requireActual<{
    createElement: (type: React.FC, props: object) => React.ReactElement;
  }>('react');
  const auth = MOCK__reactOIDCContext.useAuth();
  return {
    ...MOCK__reactOIDCContext,
    useAuth: () => auth,
    withAuthenticationRequired:
      (component: React.FC): React.FC =>
      (props: object) =>
        createElement(component, props),
  };
});

const PHONE_WIDTH = 375;
const TABLET_WIDTH = 768;
const DESKTOP_WIDTH = 1280;
const DEFAULT_WIDTH = 1024;

const setUpMarketplace = async (options: {
  enableResponsiveLayout: boolean;
  viewportWidth: number;
  pointer: 'coarse' | 'fine';
}) => {
  setViewportWidth(options.viewportWidth);
  setPointer(options.pointer);
  const pluginManager = LegendMarketplacePluginManager.create();
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    pluginManager,
    applicationStore: new ApplicationStore(
      TEST__getTestLegendMarketplaceApplicationConfig({
        enableResponsiveLayout: options.enableResponsiveLayout,
      }),
      pluginManager,
    ),
  });
  const logEvent = createSpy(
    MOCK__baseStore.applicationStore.telemetryService,
    'logEvent',
  );
  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore);
  return logEvent;
};

const getLayoutDetectedPayloads = (calls: [string, unknown][]): unknown[] =>
  calls
    .filter(
      ([eventType]) =>
        eventType === LEGEND_MARKETPLACE_APP_EVENT.LAYOUT_DETECTED,
    )
    .map(([, data]) => data);

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  setViewportWidth(DEFAULT_WIDTH);
  setPointer('fine');
});

describe(unitTest('Marketplace layout telemetry'), () => {
  test('logs a phone viewport with a coarse pointer once per page load', async () => {
    const logEvent = await setUpMarketplace({
      enableResponsiveLayout: true,
      viewportWidth: PHONE_WIDTH,
      pointer: 'coarse',
    });

    await waitFor(() =>
      expect(getLayoutDetectedPayloads(logEvent.mock.calls)).toEqual([
        {
          viewport: 'phone',
          pointer: 'coarse',
          responsiveLayout: true,
          eventId: 1,
        },
      ]),
    );

    act(() => {
      setViewportWidth(DESKTOP_WIDTH);
      setPointer('fine');
    });

    expect(getLayoutDetectedPayloads(logEvent.mock.calls)).toHaveLength(1);
  });

  test('logs a tablet viewport with a fine pointer', async () => {
    const logEvent = await setUpMarketplace({
      enableResponsiveLayout: true,
      viewportWidth: TABLET_WIDTH,
      pointer: 'fine',
    });

    await waitFor(() =>
      expect(getLayoutDetectedPayloads(logEvent.mock.calls)).toEqual([
        expect.objectContaining({
          viewport: 'tablet',
          pointer: 'fine',
          responsiveLayout: true,
        }),
      ]),
    );
  });

  test('logs the device viewport and pointer while the responsive layout is off', async () => {
    const logEvent = await setUpMarketplace({
      enableResponsiveLayout: false,
      viewportWidth: PHONE_WIDTH,
      pointer: 'coarse',
    });

    await waitFor(() =>
      expect(getLayoutDetectedPayloads(logEvent.mock.calls)).toEqual([
        expect.objectContaining({
          viewport: 'phone',
          pointer: 'coarse',
          responsiveLayout: false,
        }),
      ]),
    );
  });

  test('keeps the page mounted when the viewport crosses a breakpoint', async () => {
    await setUpMarketplace({
      enableResponsiveLayout: false,
      viewportWidth: DESKTOP_WIDTH,
      pointer: 'fine',
    });
    const page = await screen.findByText(
      (_content, element) =>
        element?.classList.contains('marketplace-lakehouse-home') ?? false,
    );

    act(() => {
      setViewportWidth(PHONE_WIDTH);
    });

    expect(page.isConnected).toBe(true);
  });

  test('sends no user agent, address or token', async () => {
    const logEvent = await setUpMarketplace({
      enableResponsiveLayout: true,
      viewportWidth: DESKTOP_WIDTH,
      pointer: 'fine',
    });

    await waitFor(() =>
      expect(getLayoutDetectedPayloads(logEvent.mock.calls)).toHaveLength(1),
    );
    const payload = JSON.stringify(
      getLayoutDetectedPayloads(logEvent.mock.calls),
    );
    expect(payload).not.toContain(navigator.userAgent);
    expect(payload).not.toContain(window.location.origin);
    expect(payload).not.toMatch(/token|url|agent/iu);
  });
});
