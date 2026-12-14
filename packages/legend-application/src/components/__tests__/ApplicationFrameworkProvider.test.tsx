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
import { render, screen } from '@testing-library/react';
import { useIsResponsiveLayoutEnabled } from '@finos/legend-art';
import { unitTest } from '@finos/legend-shared/test';
import { LegendApplicationConfig } from '../../application/LegendApplicationConfig.js';
import { LegendApplicationPluginManager } from '../../application/LegendApplicationPluginManager.js';
import type { LegendApplicationPlugin } from '../../stores/LegendApplicationPlugin.js';
import { ApplicationStore } from '../../stores/ApplicationStore.js';
import { TEST__getApplicationVersionData } from '../../stores/__test-utils__/ApplicationStoreTestUtils.js';
import { ApplicationStoreProvider } from '../ApplicationStoreProvider.js';
import { ApplicationFrameworkProvider } from '../ApplicationFrameworkProvider.js';
import { TEST__BrowserEnvironmentProvider } from '../__test-utils__/BrowserEnvironmentTestUtils.js';

const RESPONSIVE_LAYOUT_CLASS_NAME = 'legend-responsive';
const RESPONSIVE_VIEWPORT_CONTENT =
  'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content';
const LOCKED_VIEWPORT_CONTENT =
  'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';

class TestApplicationConfig extends LegendApplicationConfig {
  override getDefaultApplicationStorageKey(): string {
    return 'test-application';
  }
}

const ResponsiveLayoutState: React.FC = () => (
  <div data-testid="responsive-layout-state">
    {useIsResponsiveLayoutEnabled() ? 'enabled' : 'disabled'}
  </div>
);

const getViewportTags = (): HTMLMetaElement[] =>
  Array.from(
    document.head.querySelectorAll<HTMLMetaElement>('meta[name="viewport"]'),
  );

const addViewportTag = (content: string): HTMLMetaElement => {
  const tag = document.createElement('meta');
  tag.name = 'viewport';
  tag.content = content;
  return document.head.appendChild(tag);
};

const renderApplication = async (options: {
  simple?: boolean;
  enableResponsiveLayout?: boolean;
}): Promise<string | null> => {
  const applicationStore = new ApplicationStore(
    new TestApplicationConfig({
      configData: { appName: 'test', env: 'local' },
      versionData: TEST__getApplicationVersionData(),
    }),
    new LegendApplicationPluginManager<LegendApplicationPlugin>(),
  );
  render(
    <ApplicationStoreProvider store={applicationStore}>
      <TEST__BrowserEnvironmentProvider initialEntries={['/test']}>
        <ApplicationFrameworkProvider
          simple={options.simple}
          enableResponsiveLayout={options.enableResponsiveLayout}
          disableVirtualAssistant={true}
        >
          <ResponsiveLayoutState />
        </ApplicationFrameworkProvider>
      </TEST__BrowserEnvironmentProvider>
    </ApplicationStoreProvider>,
  );
  return (await screen.findByTestId('responsive-layout-state')).textContent;
};

describe('Responsive layout in the application framework', () => {
  test(unitTest('Is disabled by default'), async () => {
    expect(await renderApplication({})).toBe('disabled');
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      false,
    );
  });

  test(unitTest('Is enabled through the framework provider'), async () => {
    expect(await renderApplication({ enableResponsiveLayout: true })).toBe(
      'enabled',
    );
    expect(document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME)).toBe(
      true,
    );
  });

  test(
    unitTest('Is enabled through the simple framework provider'),
    async () => {
      expect(
        await renderApplication({ simple: true, enableResponsiveLayout: true }),
      ).toBe('enabled');
      expect(
        document.body.classList.contains(RESPONSIVE_LAYOUT_CLASS_NAME),
      ).toBe(true);
    },
  );
});

describe('Viewport meta tag in the application framework', () => {
  afterEach(() => {
    getViewportTags().forEach((tag) => tag.remove());
  });

  test(unitTest('Is left as the page serves it by default'), async () => {
    const servedTag = addViewportTag(LOCKED_VIEWPORT_CONTENT);
    await renderApplication({});
    expect(getViewportTags()).toEqual([servedTag]);
    expect(servedTag.content).toBe(LOCKED_VIEWPORT_CONTENT);
  });

  test(
    unitTest('Follows the device width with the responsive layout'),
    async () => {
      const servedTag = addViewportTag(LOCKED_VIEWPORT_CONTENT);
      await renderApplication({ enableResponsiveLayout: true });
      expect(getViewportTags()).toEqual([servedTag]);
      expect(servedTag.content).toBe(RESPONSIVE_VIEWPORT_CONTENT);
    },
  );

  test(
    unitTest('Is added with the responsive layout when the page has none'),
    async () => {
      await renderApplication({ simple: true, enableResponsiveLayout: true });
      expect(getViewportTags().map((tag) => tag.content)).toEqual([
        RESPONSIVE_VIEWPORT_CONTENT,
      ]);
    },
  );
});
