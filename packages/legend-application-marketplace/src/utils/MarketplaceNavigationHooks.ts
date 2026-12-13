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

import { useCallback } from 'react';
import { useIsCoarsePointer, useIsCompactLayout } from '@finos/legend-art';
import { useLegendMarketplaceApplicationStore } from '../application/providers/LegendMarketplaceFrameworkProvider.js';

/**
 * Whether Marketplace routes open in this tab: on compact layouts and touch devices, a new
 * tab would start without the sign-in that this tab keeps in its session storage.
 */
export const useOpensMarketplaceRoutesInSameTab = (): boolean => {
  const isCompactLayout = useIsCompactLayout();
  const isCoarsePointer = useIsCoarsePointer();
  return isCompactLayout || isCoarsePointer;
};

/**
 * Opens a Marketplace route in a new tab, or in this tab where
 * `useOpensMarketplaceRoutesInSameTab` says so.
 */
export const useOpenMarketplaceRoute = (): ((location: string) => void) => {
  const applicationStore = useLegendMarketplaceApplicationStore();
  const opensInSameTab = useOpensMarketplaceRoutesInSameTab();
  return useCallback(
    (location: string): void => {
      const navigator = applicationStore.navigationService.navigator;
      if (opensInSameTab) {
        navigator.goToLocation(location);
      } else {
        navigator.visitAddress(navigator.generateAddress(location));
      }
    },
    [applicationStore, opensInSameTab],
  );
};
