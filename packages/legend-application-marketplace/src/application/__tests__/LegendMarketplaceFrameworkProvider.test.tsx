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

import { describe, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { useIsResponsiveLayoutEnabled } from '@finos/legend-art';
import { unitTest } from '@finos/legend-shared/test';
import {
  ApplicationStore,
  ApplicationStoreProvider,
} from '@finos/legend-application';
import { TEST__BrowserEnvironmentProvider } from '@finos/legend-application/test';
import { TEST__getTestLegendMarketplaceApplicationConfig } from '../__test-utils__/LegendMarketplaceApplicationTestUtils.js';
import { LegendMarketplacePluginManager } from '../LegendMarketplacePluginManager.js';
import { Core_LegendMarketplaceApplicationPlugin } from '../extensions/Core_LegendMarketplaceApplicationPlugin.js';
import { LegendMarketplaceFrameworkProvider } from '../providers/LegendMarketplaceFrameworkProvider.js';

const RESPONSIVE_LAYOUT_CLASS_NAME = 'legend-responsive';

const ResponsiveLayoutState: React.FC = () => (
  <div data-testid="responsive-layout-state">
    {useIsResponsiveLayoutEnabled() ? 'enabled' : 'disabled'}
  </div>
);

const renderFrameworkProvider = async (
  enableResponsiveLayout?: boolean,
): Promise<{ state: string | null; unmount: () => void }> => {
  const pluginManager = LegendMarketplacePluginManager.create();
  pluginManager
    .usePlugins([new Core_LegendMarketplaceApplicationPlugin()])
    .install();
  const applicationStore = new ApplicationStore(
    TEST__getTestLegendMarketplaceApplicationConfig({ enableResponsiveLayout }),
    pluginManager,
  );
  const { unmount } = render(
    <ApplicationStoreProvider store={applicationStore}>
      <TEST__BrowserEnvironmentProvider initialEntries={['/']}>
        <LegendMarketplaceFrameworkProvider>
          <ResponsiveLayoutState />
        </LegendMarketplaceFrameworkProvider>
      </TEST__BrowserEnvironmentProvider>
    </ApplicationStoreProvider>,
  );
  return {
    state: (await screen.findByTestId('responsive-layout-state')).textContent,
    unmount,
  };
};

describe(unitTest('LegendMarketplaceFrameworkProvider'), () => {
  test('leaves the responsive layout off when the flag is not set', async () => {
    const { state, unmount } = await renderFrameworkProvider();

    expect(state).toBe('disabled');
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      false,
    );
    unmount();
  });

  test('enables the responsive layout when the flag is set', async () => {
    const { state, unmount } = await renderFrameworkProvider(true);

    expect(state).toBe('enabled');
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      true,
    );
    unmount();
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      false,
    );
  });
});
