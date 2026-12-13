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
import { act, fireEvent, screen, within } from '@testing-library/react';
import { guaranteeNonNullable } from '@finos/legend-shared';
import { createSpy } from '@finos/legend-shared/test';
import { setViewportWidth } from '@finos/legend-dev-utils/jest/mockMatchMedia';
import {
  TEST__provideMockLegendMarketplaceBaseStore,
  TEST__setUpMarketplaceLakehouse,
} from '../../components/__test-utils__/LegendMarketplaceStoreTestUtils.js';
import {
  IntelligenceCatalogType,
  type IntelligenceCatalogStore,
} from '../../stores/intelligence/IntelligenceCatalogStore.js';

jest.mock('react-oidc-context', () => {
  const { MOCK__reactOIDCContext } = jest.requireActual<{
    MOCK__reactOIDCContext: unknown;
  }>('@finos/legend-shared/test');
  return MOCK__reactOIDCContext;
});

const mockCatalogStores: IntelligenceCatalogStore[] = [];

jest.mock(
  '../../application/providers/IntelligenceCatalogStoreProvider.js',
  () => {
    const actual = jest.requireActual<{
      useIntelligenceCatalogStore: () => IntelligenceCatalogStore;
    }>('../../application/providers/IntelligenceCatalogStoreProvider.js');
    return {
      ...actual,
      useIntelligenceCatalogStore: (): IntelligenceCatalogStore => {
        const store = actual.useIntelligenceCatalogStore();
        mockCatalogStores.push(store);
        return store;
      },
    };
  },
);

const AGENTS_ROUTE = '/agents';
const PHONE_WIDTH = 375;
const DEFAULT_WIDTH = 1024;
const SIDEBAR_SELECTOR = '.marketplace-lakehouse-search-results__sidebar';

const TEST_DATA__mcpServerPage = {
  servers: [
    {
      name: 'vendor-a-mcp',
      display_name: 'Vendor A - Prices',
      url: 'https://example.test/api/mcp/services/server/ServiceA',
      description: 'Sample MCP server used for testing.',
      type: 'STREAMABLE',
      active: true,
      require_approval: false,
      version: 1,
    },
  ],
  total_pages: 1,
};

const setupTestComponent = async (): Promise<void> => {
  const MOCK__baseStore = await TEST__provideMockLegendMarketplaceBaseStore({
    enableResponsiveLayout: true,
  });
  createSpy(
    MOCK__baseStore.marketplaceServerClient,
    'getMcpServers',
  ).mockResolvedValue(TEST_DATA__mcpServerPage);
  await TEST__setUpMarketplaceLakehouse(MOCK__baseStore, AGENTS_ROUTE);
  await screen.findByText('Vendor A - Prices');
};

const getCatalogStore = (): IntelligenceCatalogStore =>
  guaranteeNonNullable(
    mockCatalogStores.at(-1),
    'The intelligence catalog page did not read its store',
  );

describe('LegendMarketplaceAgents', () => {
  describe('Responsive layout', () => {
    beforeEach(() => {
      mockCatalogStores.length = 0;
      setViewportWidth(PHONE_WIDTH);
    });

    afterEach(() => {
      act(() => setViewportWidth(DEFAULT_WIDTH));
    });

    test('opens the MCP server filters in a sheet on a phone', async () => {
      await setupTestComponent();

      fireEvent.click(screen.getByRole('radio', { name: 'MCPs' }));

      expect(document.querySelector(SIDEBAR_SELECTOR)).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
      const sheet = await screen.findByRole('dialog', { name: 'Filters' });
      expect(within(sheet).getByText('Provider')).toBeDefined();
      expect(within(sheet).getByText('Vendor A')).toBeDefined();
    });

    test('marks the filters button as applied only for vendor filters', async () => {
      await setupTestComponent();
      fireEvent.click(screen.getByRole('radio', { name: 'MCPs' }));

      act(() => getCatalogStore().setSearchQuery('Vendor A'));

      expect(screen.getByRole('button', { name: 'Filters' })).toBeDefined();
      expect(
        screen.queryByRole('button', { name: 'Filters (applied)' }),
      ).toBeNull();

      act(() => getCatalogStore().toggleVendorFilter('Vendor A'));

      expect(
        screen.getByRole('button', { name: 'Filters (applied)' }),
      ).toBeDefined();
    });

    test('shows neither the sidebar nor a filters button for agents on a phone', async () => {
      await setupTestComponent();
      expect(screen.getByRole('button', { name: 'Filters' })).toBeDefined();

      act(() =>
        getCatalogStore().setCatalogType(IntelligenceCatalogType.AGENTS),
      );

      expect(document.querySelector(SIDEBAR_SELECTOR)).toBeNull();
      expect(screen.queryByRole('button', { name: /^Filters/u })).toBeNull();
    });
  });
});
